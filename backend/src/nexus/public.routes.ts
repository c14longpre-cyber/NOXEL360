/**
 * NOXEL NEXUS — service commun (idée 15 du doc NEXUS).
 *
 * Un seul endroit pour la langue, la région, les fêtes et les profils de
 * marché, lisible par tous les modules NOXEL (SEO, FORGE, SPECTRA, MARKETING)
 * et par Maestro. Lecture seule, sans compte, sans témoin, aucune donnée
 * gardée : chaque réponse est calculée à partir de la requête.
 *
 *   GET /api/nexus/v1/resolve?country=CA&subdivision=CA-QC&languages=en-US,fr&available=fr,en
 *   GET /api/nexus/v1/countries/:iso2
 *   GET /api/nexus/v1/holidays?region=CA-QC&year=2027[&lang=fr]
 *   GET /api/nexus/v1/holidays.ics?region=CA-QC&year=2027&lang=fr
 *   GET /api/nexus/v1/markets[?codes=CA-QC,FR&lang=fr]
 */
import fs from "fs";
import path from "path";
import { Router, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { resolveLanguage, SUBDIVISION_LANGUAGES } from "./core/resolve";
import { CONFIDENCE_OF, HOLIDAY_NOTICE, HOLIDAY_REGIONS, HOLIDAY_SOURCES, holidaysFor, holidaysToIcs } from "./core/holidays";
import { MARKETS, exportMarketProfile } from "./core/markets";
import { AD_NOTICE, AD_REGIONS, MARKET_AD_REGIONS, adRegion } from "./core/adRules";
import { checkAd } from "./core/adCheck";

export const nexusPublicRouter = Router();

/** Origines des sites NOXEL autorisées à lire le service depuis le navigateur. */
export const NEXUS_PUBLIC_ORIGINS = [
  "https://noxel360.com",
  "https://www.noxel360.com",
  "https://app.noxel360.com",
  "https://noxelseo.com",
  "https://www.noxelseo.com",
  "https://noxelforge.com",
  "https://www.noxelforge.com",
  "https://noxelspectra.com",
  "https://www.noxelspectra.com",
  "https://app.noxelspectra.com",
  "https://noxelmarketing.com",
  "https://www.noxelmarketing.com",
  "https://noxeladapt.com",
  "https://www.noxeladapt.com",
  "http://localhost:5173",
];

let countries: Record<string, string[]> | null = null;
function countryLanguages(): Record<string, string[]> {
  if (!countries) {
    const file = path.join(__dirname, "..", "..", "data", "nexus-country-languages.json");
    countries = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, string[]>;
  }
  return countries;
}

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: "draft-6",
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => res.status(429).json({ ok: false, error: "Too many requests" }),
});
nexusPublicRouter.use(limiter);
nexusPublicRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "public, max-age=3600");
  next();
});

const list = (v: unknown, max = 12) =>
  String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(s))
    .slice(0, max);

const iso2 = (v: unknown) => {
  const s = String(v ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(s) ? s : null;
};

const langOf = (v: unknown): "fr" | "en" => (String(v ?? "").toLowerCase().startsWith("fr") ? "fr" : "en");

/** Version et liste des routes : lue par la page de statut https://noxel360.com/nexus/api/ */
export const NEXUS_API_VERSION = "1.2.0";
nexusPublicRouter.get("/", (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: "NOXEL NEXUS",
    version: NEXUS_API_VERSION,
    docs: "https://noxel360.com/nexus/api/",
    endpoints: ["/resolve", "/countries/:iso2", "/holidays", "/holidays.ics", "/markets", "/ad-rules", "/ad-check"],
  });
});

nexusPublicRouter.get("/resolve", (req: Request, res: Response) => {
  const country = iso2(req.query.country);
  const subRaw = String(req.query.subdivision ?? "").trim().toUpperCase();
  const subdivision = /^[A-Z]{2}-[A-Z0-9]{1,3}$/.test(subRaw) ? subRaw : null;
  const userLanguages = list(req.query.languages ?? req.headers["accept-language"]?.split(";")[0]);
  const available = list(req.query.available);
  const officialLanguages = country ? countryLanguages()[country] ?? [] : [];
  const language = resolveLanguage({ countryLanguages: officialLanguages, subdivision, userLanguages, available });
  res.json({ ok: true, language, country, subdivision, officialLanguages, subdivisionLanguages: subdivision ? SUBDIVISION_LANGUAGES[subdivision] ?? null : null });
});

nexusPublicRouter.get("/countries/:iso2", (req: Request, res: Response) => {
  const code = iso2(req.params.iso2);
  const langs = code ? countryLanguages()[code] : undefined;
  if (!code || !langs) return res.status(404).json({ ok: false, error: "Unknown country" });
  return res.json({ ok: true, country: code, officialLanguages: langs });
});

function holidayParams(req: Request) {
  const region = String(req.query.region ?? "").toUpperCase();
  const year = Number(req.query.year ?? new Date().getUTCFullYear());
  if (!HOLIDAY_REGIONS.some((r) => r.code === region)) return { error: "Unknown region", regions: HOLIDAY_REGIONS.map((r) => r.code) };
  if (!Number.isInteger(year) || year < 1990 || year > 2100) return { error: "Invalid year" };
  return { region, year };
}

nexusPublicRouter.get("/holidays", (req: Request, res: Response) => {
  const p = holidayParams(req);
  if ("error" in p) return res.status(400).json({ ok: false, ...p });
  return res.json({
    ok: true,
    region: p.region,
    year: p.year,
    holidays: holidaysFor(p.region, p.year).map((h) => ({ ...h, confidence: CONFIDENCE_OF[h.kind] })),
    source: HOLIDAY_SOURCES[p.region] ?? null,
    notice: HOLIDAY_NOTICE,
  });
});

nexusPublicRouter.get("/holidays.ics", (req: Request, res: Response) => {
  const p = holidayParams(req);
  if ("error" in p) return res.status(400).json({ ok: false, ...p });
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="nexus-${p.region.toLowerCase()}-${p.year}.ics"`);
  return res.send(holidaysToIcs(p.region, p.year, langOf(req.query.lang)));
});

nexusPublicRouter.get("/markets", (req: Request, res: Response) => {
  const codes = String(req.query.codes ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  if (!codes.length) return res.json({ ok: true, markets: MARKETS });
  const lang = langOf(req.query.lang);
  const profile = exportMarketProfile(codes, lang);
  // Normes publicitaires du marché (v3) : sujet, règle et source, pour NOXEL MARKETING.
  const markets = profile.markets.map((m) => ({
    ...m,
    advertising: (MARKET_AD_REGIONS[m.code] ?? []).flatMap((r) =>
      (adRegion(r)?.rules ?? []).map((rule) => ({ region: r, topic: rule.topic[lang], rule: rule.rule[lang], source: rule.source, risk: rule.risk, confidence: rule.confidence }))
    ),
  }));
  return res.json({ ok: true, ...profile, markets });
});

/** GET /api/nexus/v1/ad-rules?regions=CA-QC,US&lang=fr — normes publicitaires par région, avec sources. */
nexusPublicRouter.get("/ad-rules", (req: Request, res: Response) => {
  const lang = langOf(req.query.lang);
  const wanted = String(req.query.regions ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  const regions = AD_REGIONS.filter((r) => !wanted.length || wanted.includes(r.code)).map((r) => ({
    code: r.code,
    name: r.name[lang],
    rules: r.rules.map((x) => ({ id: x.id, topic: x.topic[lang], rule: x.rule[lang], correction: x.correction?.[lang] ?? null, source: x.source, checked: x.checked, confidence: x.confidence, risk: x.risk })),
  }));
  res.json({ ok: true, notice: AD_NOTICE[lang], regions });
});

/**
 * GET /api/nexus/v1/ad-check?text=…&regions=CA-QC,US&paid=1&children=1&retouched=1
 * Vérificateur d'annonce : risques par région (texte de 2000 caractères au plus).
 */
nexusPublicRouter.get("/ad-check", (req: Request, res: Response) => {
  const text = String(req.query.text ?? "").trim();
  if (!text || text.length > 2000) return res.status(400).json({ ok: false, error: "Missing or too long text (max 2000)" });
  const known = new Set(AD_REGIONS.map((r) => r.code));
  const regions = String(req.query.regions ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((r) => known.has(r));
  if (!regions.length) return res.status(400).json({ ok: false, error: "Unknown regions", regions: [...known] });
  const flag = (v: unknown) => v === "1" || v === "true";
  res.json({ ok: true, findings: checkAd(text, regions, { paid: flag(req.query.paid), children: flag(req.query.children), retouched: flag(req.query.retouched) }) });
});
