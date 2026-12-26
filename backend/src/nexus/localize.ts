/**
 * NOXEL NEXUS v3 — contenu non localisé (idée 3), langue par section (idée 8),
 * sélecteur de langue (idée 6) et accessibilité internationale. Fonctions pures,
 * testées dans test/nexus.test.mjs ; elles rendent des codes de problème du catalogue issues.ts.
 */
import { detectLang } from "./langDetect";
import type { ScannedPage, SectionName, TextBlock } from "./htmlScan";

export type Market = "CA" | "FR" | "BE" | "US" | null;

/** Marché visé par une page : région de la langue déclarée, sinon le domaine (.ca, .fr, .be). */
export function pageMarket(htmlLang: string | null, url: string): Market {
  const region = (htmlLang ?? "").split(/[-_]/)[1]?.toUpperCase();
  if (region === "CA" || region === "FR" || region === "BE" || region === "US") return region;
  let host = "";
  try {
    host = new URL(url).hostname;
  } catch {
    host = "";
  }
  if (host.endsWith(".ca")) return "CA";
  if (host.endsWith(".fr")) return "FR";
  if (host.endsWith(".be")) return "BE";
  return null;
}

export type Finding = { code: string; ctx?: Record<string, string | number | { fr: string; en: string }>; examples: { kind: string; text: string }[] };

const snippet = (text: string, i: number, len: number) => text.slice(Math.max(0, i - 30), i + len + 30).replace(/\s+/g, " ").trim();

function findAll(text: string, re: RegExp, max = 3): { at: number; m: RegExpExecArray }[] {
  const out: { at: number; m: RegExpExecArray }[] = [];
  const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
  let m: RegExpExecArray | null;
  while ((m = g.exec(text)) && out.length < max) out.push({ at: m.index, m });
  return out;
}

/** Signes de contenu non adapté au marché, sur le texte visible d'une page. */
export function localizationFindings(blocks: TextBlock[], pageLang: "fr" | "en" | "unknown", market: Market, telLinks: string[] = []): Finding[] {
  const text = blocks.map((b) => b.text).join(" \n ");
  const out: Finding[] = [];
  const ex = (hits: { at: number; m: RegExpExecArray }[]) => hits.map((h) => ({ kind: "paragraph", text: snippet(text, h.at, h.m[0].length) }));

  if (market === "CA") {
    const usd = findAll(text, /\b(US\s?\$|USD|\$\s?US)\b/i);
    if (usd.length) out.push({ code: "usd_on_canadian_page", examples: ex(usd) });
  }
  if (pageLang === "fr") {
    const priced = findAll(text, /(^|[\s(])\$\s?\d+(?:[.,]\d{1,2})?\b/);
    if (priced.length) out.push({ code: "english_price_format", examples: ex(priced) });
  }
  const dates = findAll(text, /\b(0?[1-9]|1[0-2])[/.-](0?[1-9]|1[0-2])[/.-](\d{4}|\d{2})\b/, 3).filter((h) => h.m[1] !== h.m[2]);
  if (dates.length) out.push({ code: "ambiguous_date", examples: ex(dates) });
  if (market === "CA" || market === "FR" || market === "BE") {
    const units = findAll(text, /\b\d+(?:[.,]\d+)?\s?(lbs?|miles?|mi|ft|feet|inches|oz|gallons?|°F)(?![a-z])/i);
    if (units.length) out.push({ code: "imperial_units", examples: ex(units) });
  }
  if (pageLang === "fr" && market === "CA") {
    const euro = findAll(text, /\b(e-mail|email|week-end|newsletter|shopping|parking|mail)\b/i, 5);
    if (euro.length) {
      const words = [...new Set(euro.map((h) => h.m[1].toLowerCase()))].join(", ");
      out.push({ code: "european_terms_quebec", ctx: { words }, examples: ex(euro) });
    }
  }
  const tel = telLinks.filter(Boolean);
  if (market === "CA" || market === "US") {
    const foreign = tel.filter((t) => t.startsWith("+") && !t.startsWith("+1"));
    if (foreign.length) out.push({ code: "foreign_phone", ctx: { number: foreign[0] }, examples: foreign.slice(0, 3).map((t) => ({ kind: "link", text: t })) });
  } else if (market === "FR" || market === "BE") {
    const foreign = tel.filter((t) => t.startsWith("+1"));
    if (foreign.length) out.push({ code: "foreign_phone", ctx: { number: foreign[0] }, examples: foreign.slice(0, 3).map((t) => ({ kind: "link", text: t })) });
  }
  return out;
}

export const SECTION_NAMES: Record<SectionName, { fr: string; en: string }> = {
  nav: { fr: "navigation", en: "navigation" },
  header: { fr: "en-tête", en: "header" },
  footer: { fr: "pied de page", en: "footer" },
  form: { fr: "formulaire", en: "form" },
  main: { fr: "texte principal", en: "main text" },
};

/** Zones d'une page qui sont dans une autre langue que la page. */
export function sectionsInOtherLanguage(scan: ScannedPage, pageLang: "fr" | "en"): SectionName[] {
  const out: SectionName[] = [];
  for (const [name, text] of Object.entries(scan.sections) as [SectionName, string][]) {
    const l = detectLang(text);
    if (l !== "unknown" && l !== pageLang) out.push(name);
  }
  return out;
}

export const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "yi", "ps", "sd", "ug", "dv", "ckb"]);

/** Problèmes du sélecteur de langue de l'accueil d'un site bilingue. */
export function switcherFindings(scan: ScannedPage): Finding[] {
  const s = scan.switcher;
  if (!s.length) return [{ code: "switcher_missing", examples: [] }];
  const out: Finding[] = [];
  if (s.some((x) => x.flag)) out.push({ code: "switcher_flags", examples: s.filter((x) => x.flag).slice(0, 3).map((x) => ({ kind: "link", text: x.text || "🏳" })) });
  if (s.every((x) => x.codeOnly)) out.push({ code: "switcher_codes_only", examples: s.slice(0, 3).map((x) => ({ kind: "link", text: x.text })) });
  if (s.some((x) => !x.hasLangAttr)) out.push({ code: "switcher_no_lang_attr", examples: s.filter((x) => !x.hasLangAttr).slice(0, 3).map((x) => ({ kind: "link", text: x.text })) });
  return out;
}
