/**
 * NOXEL NEXUS pro (v3) — fonctions liées au compte, gardées sur le serveur
 * (choix de Christian, 26 déc. 2026). Monté sur /api/nexus-pro APRÈS le CORS
 * général (témoin de session, liste blanche des origines). JSON obligatoire
 * pour les écritures : un autre site ne peut pas les envoyer au nom du visiteur.
 *
 * GET    /api/nexus-pro/ai/quota
 * POST   /api/nexus-pro/ai/regional        { text, targets: [{ market, lang }], styles?, kind?, audience?, projectId? }
 * GET    /api/nexus-pro/projects
 * POST   /api/nexus-pro/projects           { name, siteUrl, markets?, notes? }
 * PATCH  /api/nexus-pro/projects/:id
 * DELETE /api/nexus-pro/projects/:id
 * GET    /api/nexus-pro/projects/:id/snapshots
 * POST   /api/nexus-pro/projects/:id/check (diagnostic + visibilité IA, garde un résumé)
 */
import Anthropic from "@anthropic-ai/sdk";
import { Router, type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { findSessionById, readSessionIdFromRequest, touchSession } from "../auth/auth.session";
import { findUserById } from "../auth/repos/user.repo";
import { asyncRoute } from "../utils/http";
import { runBilingualCheck } from "./bilingualCheck";
import { MARKETS } from "./core/markets";
import { checkUrl, FetchRefused } from "./safeFetch";
import { runAiVisibility } from "./pro/aiVisibility";
import { compareSnapshots, summarize } from "./pro/history";
import { adaptText, jobsFor, MAX_AUDIENCE, MAX_STYLES, parseRequest, STYLES, type MessagesClient } from "./pro/regionalContent";
import * as store from "./pro/store";

export const nexusProRouter = Router();

/** Limites de l'IA : textes par compte et par jour, et pour tous les comptes ensemble. */
export const AI_DAILY_LIMIT = Number(process.env.NEXUS_AI_DAILY_LIMIT || 30);
export const AI_GLOBAL_DAILY_LIMIT = Number(process.env.NEXUS_AI_GLOBAL_DAILY_LIMIT || 500);

let client: MessagesClient | null = null;
/** Tests seulement : remplace le client Anthropic par un faux. */
export function setAiClientForTests(fake: MessagesClient | null) {
  client = fake;
}
function aiClient(): MessagesClient | null {
  if (process.env.NEXUS_AI === "off") return null;
  if (client) return client;
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic();
  return client;
}

type Authed = Request & { userId?: string };

async function requireUser(req: Authed, res: Response, next: NextFunction) {
  const sessionId = readSessionIdFromRequest(req);
  const session = sessionId ? await findSessionById(sessionId) : null;
  const user = session ? await findUserById(session.userId) : null;
  if (!session || !user) return res.status(401).json({ ok: false, error: "You must be signed in first" });
  await touchSession(session.id, session.lastSeenAt);
  req.userId = user.id;
  next();
}

function requireJson(req: Request, res: Response, next: NextFunction) {
  if (req.method !== "GET" && req.method !== "DELETE" && !req.is("application/json")) {
    return res.status(400).json({ ok: false, error: "JSON body required" });
  }
  next();
}

const perUser = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-6",
    legacyHeaders: false,
    keyGenerator: (req: Request) => (req as Authed).userId ?? "anon",
    handler: (_req: Request, res: Response) => res.status(429).json({ ok: false, error: message }),
  });
const aiBurst = perUser(60_000, 6, "Too many requests. Please wait a minute.");
const checkLimiter = perUser(15 * 60_000, 10, "Too many checks. Please try again in a few minutes.");

nexusProRouter.use(asyncRoute(requireUser), requireJson);

// ---------- Contenu régionalisé ----------
nexusProRouter.get(
  "/ai/quota",
  asyncRoute(async (req: Authed, res) => {
    const used = await store.aiUsedToday(req.userId!);
    res.json({ ok: true, configured: !!aiClient(), limit: AI_DAILY_LIMIT, used: used.mine, remaining: Math.max(0, AI_DAILY_LIMIT - used.mine) });
  })
);

nexusProRouter.post(
  "/ai/regional",
  aiBurst,
  asyncRoute(async (req: Authed, res) => {
    const ai = aiClient();
    if (!ai) return res.status(503).json({ ok: false, error: "Regional content is not available yet" });
    const parsed = parseRequest(req.body);
    if ("error" in parsed) return res.status(400).json({ ok: false, error: parsed.error });
    // Projet client : on garde ses styles et son public pour ses textes futurs.
    if (parsed.projectId) {
      const project = await store.updateProject(req.userId!, parsed.projectId, { writingStyles: parsed.styles, audience: parsed.audience });
      if (!project) return res.status(404).json({ ok: false, error: "Project not found" });
    }
    const jobs = jobsFor(parsed);
    if (!(await store.reserveAi(req.userId!, jobs.length, AI_DAILY_LIMIT, AI_GLOBAL_DAILY_LIMIT))) {
      return res.status(429).json({ ok: false, error: "Daily limit reached", limit: AI_DAILY_LIMIT });
    }
    const results = await Promise.all(jobs.map((j) => adaptText(ai, parsed.text, j, parsed.kind, parsed.audience)));
    await store.refundAi(req.userId!, results.filter((r) => r.error).length);
    const used = await store.aiUsedToday(req.userId!);
    res.json({ ok: true, results, remaining: Math.max(0, AI_DAILY_LIMIT - used.mine), savedToProject: parsed.projectId });
  })
);

// ---------- Projets clients ----------
const MARKET_CODES = new Set(MARKETS.map((m) => m.code));

function projectInput(body: Record<string, unknown>, partial: boolean): { error: string } | Partial<store.ProjectInput> {
  const out: Partial<store.ProjectInput> = {};
  if (body.name !== undefined || !partial) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) return { error: "Invalid name" };
    out.name = name;
  }
  if (body.siteUrl !== undefined || !partial) {
    const raw = typeof body.siteUrl === "string" ? body.siteUrl.trim() : "";
    try {
      out.siteUrl = checkUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).toString();
    } catch {
      return { error: "Invalid site address" };
    }
  }
  if (body.markets !== undefined) {
    if (!Array.isArray(body.markets) || body.markets.some((m) => !MARKET_CODES.has(String(m)))) return { error: "Invalid markets" };
    out.markets = [...new Set(body.markets.map(String))];
  } else if (!partial) out.markets = [];
  if (body.notes !== undefined) {
    if (body.notes !== null && (typeof body.notes !== "string" || body.notes.length > 2000)) return { error: "Invalid notes" };
    out.notes = (body.notes as string | null) || null;
  } else if (!partial) out.notes = null;
  if (body.writingStyles !== undefined) {
    const ws = body.writingStyles;
    if (!Array.isArray(ws) || ws.length > MAX_STYLES || ws.some((x) => !Object.prototype.hasOwnProperty.call(STYLES, String(x)))) return { error: "Invalid writing styles" };
    out.writingStyles = [...new Set(ws.map(String))];
  } else if (!partial) out.writingStyles = [];
  if (body.audience !== undefined) {
    if (body.audience !== null && (typeof body.audience !== "string" || body.audience.trim().length > MAX_AUDIENCE)) return { error: "Invalid audience" };
    out.audience = typeof body.audience === "string" ? body.audience.trim() || null : null;
  } else if (!partial) out.audience = null;
  return out;
}

nexusProRouter.get(
  "/projects",
  asyncRoute(async (req: Authed, res) => {
    res.json({ ok: true, projects: await store.listProjects(req.userId!), max: store.MAX_PROJECTS });
  })
);

nexusProRouter.post(
  "/projects",
  asyncRoute(async (req: Authed, res) => {
    const input = projectInput(req.body ?? {}, false);
    if ("error" in input) return res.status(400).json({ ok: false, error: input.error });
    if ((await store.countProjects(req.userId!)) >= store.MAX_PROJECTS) return res.status(400).json({ ok: false, error: "Too many projects" });
    const project = await store.createProject(req.userId!, input as store.ProjectInput);
    res.status(201).json({ ok: true, project });
  })
);

nexusProRouter.patch(
  "/projects/:id",
  asyncRoute(async (req: Authed, res) => {
    const input = projectInput(req.body ?? {}, true);
    if ("error" in input) return res.status(400).json({ ok: false, error: input.error });
    const project = await store.updateProject(req.userId!, String(req.params.id), input);
    if (!project) return res.status(404).json({ ok: false, error: "Project not found" });
    res.json({ ok: true, project });
  })
);

nexusProRouter.delete(
  "/projects/:id",
  asyncRoute(async (req: Authed, res) => {
    const ok = await store.deleteProject(req.userId!, String(req.params.id));
    if (!ok) return res.status(404).json({ ok: false, error: "Project not found" });
    res.json({ ok: true });
  })
);

nexusProRouter.get(
  "/projects/:id/snapshots",
  asyncRoute(async (req: Authed, res) => {
    const project = await store.getProject(req.userId!, String(req.params.id));
    if (!project) return res.status(404).json({ ok: false, error: "Project not found" });
    res.json({ ok: true, project, snapshots: await store.listSnapshots(req.userId!, project.id) });
  })
);

nexusProRouter.post(
  "/projects/:id/check",
  checkLimiter,
  asyncRoute(async (req: Authed, res) => {
    const project = await store.getProject(req.userId!, String(req.params.id));
    if (!project) return res.status(404).json({ ok: false, error: "Project not found" });
    let report;
    try {
      report = await runBilingualCheck(project.siteUrl);
    } catch (error) {
      if (error instanceof FetchRefused) return res.status(400).json({ ok: false, error: error.message });
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code === "EBLOCKED") return res.status(400).json({ ok: false, error: "Address not allowed" });
      if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ETIMEDOUT") {
        return res.status(400).json({ ok: false, error: "The site could not be reached" });
      }
      throw error;
    }
    const ai = await runAiVisibility(report).catch(() => null);
    const previous = (await store.listSnapshots(req.userId!, project.id))[0] ?? null;
    const snapshot = await store.addSnapshot(req.userId!, project.id, report.score, ai?.score ?? null, summarize(report, ai));
    res.json({ ok: true, report, ai, snapshot, previous, comparison: previous ? compareSnapshots(previous, snapshot) : null });
  })
);
