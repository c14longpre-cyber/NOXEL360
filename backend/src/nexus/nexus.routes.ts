import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { runBilingualCheck } from "./bilingualCheck";
import { FetchRefused } from "./safeFetch";
import { MAX_AD_TEXT, cleanAdRegions, runTrustCheck } from "./trust";
import { runReputationCheck } from "./reputation";

export const nexusRouter = Router();

/** Vérificateur bilingue : 10 analyses par 15 minutes et par adresse IP. */
const checkLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-6",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    res.status(429).json({ ok: false, error: "Too many checks. Please try again in a few minutes." });
  },
});

/**
 * POST /api/nexus/bilingual-check { url } — idées 7 et 8 du doc NEXUS.
 * Lit au plus 12 pages publiques du site et renvoie le rapport.
 */
nexusRouter.post("/bilingual-check", checkLimiter, async (req: Request, res: Response) => {
  const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  if (!url || url.length > 2048) {
    return res.status(400).json({ ok: false, error: "Missing or invalid url" });
  }
  try {
    const report = await runBilingualCheck(url);
    return res.status(200).json({ ok: true, report });
  } catch (error) {
    if (error instanceof FetchRefused) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "EBLOCKED") return res.status(400).json({ ok: false, error: "Address not allowed" });
    if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ETIMEDOUT") {
      return res.status(400).json({ ok: false, error: "The site could not be reached" });
    }
    console.error("[nexus] bilingual-check :", error);
    return res.status(500).json({ ok: false, error: "Check failed" });
  }
});

/**
 * POST /api/nexus/trust-check { url, adText?, adRegions? } — normes commerciales et confiance (v3).
 * Lit l'accueil et au plus 5 pages utiles, fait 15 vérifications. Rien n'est gardé.
 */
nexusRouter.post("/trust-check", checkLimiter, async (req: Request, res: Response) => {
  const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  const adText = typeof req.body?.adText === "string" ? req.body.adText.slice(0, MAX_AD_TEXT) : undefined;
  if (!url || url.length > 2048) {
    return res.status(400).json({ ok: false, error: "Missing or invalid url" });
  }
  try {
    const report = await runTrustCheck(url, adText, cleanAdRegions(req.body?.adRegions));
    return res.status(200).json({ ok: true, report });
  } catch (error) {
    if (error instanceof FetchRefused) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "EBLOCKED") return res.status(400).json({ ok: false, error: "Address not allowed" });
    if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ETIMEDOUT") {
      return res.status(400).json({ ok: false, error: "The site could not be reached" });
    }
    console.error("[nexus] trust-check :", error);
    return res.status(500).json({ ok: false, error: "Check failed" });
  }
});

/**
 * POST /api/nexus/reputation-check { url } — réputation numérique, première version (v3).
 * Ce que le site dit de l'entreprise (nom, adresse, téléphone, courriel, profils sociaux,
 * sameAs, fiche Google). Lit l'accueil et au plus 2 pages. Rien n'est gardé.
 */
nexusRouter.post("/reputation-check", checkLimiter, async (req: Request, res: Response) => {
  const url = typeof req.body?.url === "string" ? req.body.url.trim() : "";
  if (!url || url.length > 2048) {
    return res.status(400).json({ ok: false, error: "Missing or invalid url" });
  }
  try {
    const report = await runReputationCheck(url);
    return res.status(200).json({ ok: true, report });
  } catch (error) {
    if (error instanceof FetchRefused) {
      return res.status(400).json({ ok: false, error: error.message });
    }
    const code = (error as NodeJS.ErrnoException)?.code;
    if (code === "EBLOCKED") return res.status(400).json({ ok: false, error: "Address not allowed" });
    if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ETIMEDOUT") {
      return res.status(400).json({ ok: false, error: "The site could not be reached" });
    }
    console.error("[nexus] reputation-check :", error);
    return res.status(500).json({ ok: false, error: "Check failed" });
  }
});

/**
 * GET /api/nexus/trust-check?url=&adRegions=CA-QC,CA et GET /api/nexus/reputation-check?url=
 * Mêmes vérifications que les POST, lisibles d'un simple lien (essais, autres outils NOXEL).
 * Même limite (bilingual-check, trust-check et reputation-check partagent 10 analyses / 15 min).
 */
nexusRouter.get("/trust-check", checkLimiter, async (req: Request, res: Response) => {
  const url = typeof req.query.url === "string" ? req.query.url.trim() : "";
  if (!url || url.length > 2048) return res.status(400).json({ ok: false, error: "Missing or invalid url" });
  const adText = typeof req.query.adText === "string" ? req.query.adText.slice(0, MAX_AD_TEXT) : undefined;
  try {
    return res.status(200).json({ ok: true, report: await runTrustCheck(url, adText, cleanAdRegions(req.query.adRegions)) });
  } catch (error) {
    return sendCheckError(res, error, "trust-check");
  }
});

nexusRouter.get("/reputation-check", checkLimiter, async (req: Request, res: Response) => {
  const url = typeof req.query.url === "string" ? req.query.url.trim() : "";
  if (!url || url.length > 2048) return res.status(400).json({ ok: false, error: "Missing or invalid url" });
  try {
    return res.status(200).json({ ok: true, report: await runReputationCheck(url) });
  } catch (error) {
    return sendCheckError(res, error, "reputation-check");
  }
});

function sendCheckError(res: Response, error: unknown, name: string) {
  if (error instanceof FetchRefused) return res.status(400).json({ ok: false, error: error.message });
  const code = (error as NodeJS.ErrnoException)?.code;
  if (code === "EBLOCKED") return res.status(400).json({ ok: false, error: "Address not allowed" });
  if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ETIMEDOUT") {
    return res.status(400).json({ ok: false, error: "The site could not be reached" });
  }
  console.error(`[nexus] ${name} :`, error);
  return res.status(500).json({ ok: false, error: "Check failed" });
}
