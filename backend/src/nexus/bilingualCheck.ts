/**
 * NOXEL NEXUS — diagnostic international d'un site (v2).
 *
 * À partir d'une adresse, lit au plus MAX_PAGES pages du même site (la page
 * de départ, ses versions hreflang et ses liens internes), robots.txt et le
 * plan du site, puis repère :
 *   - codes HTTP, redirections (chaînes, boucles), hreflang vers une redirection ;
 *   - lang déclaré contre langue détectée ;
 *   - hreflang absents, invalides, non réciproques, sans x-default, vers la
 *     mauvaise langue, dans le HTML, l'en-tête HTTP Link ou le plan du site ;
 *   - canonique incompatible avec hreflang, noindex, pages bloquées par robots.txt ;
 *   - pages sans leur version dans l'autre langue et texte resté en anglais
 *     sur une page française.
 * Chaque problème : niveau (critique, important, amélioration, information),
 * pourquoi, correction et exemple de code (issues.ts).
 * C'est une aide pour repérer, pas un avis juridique.
 */
import { safeFetch, checkUrl, RedirectLoop, type FetchedPage } from "./safeFetch";
import { scanHtml, type ScannedPage, type TextBlock } from "./htmlScan";
import { detectLang, type Lang } from "./langDetect";
import { parseRobots, isBlocked, type Robots } from "./robots";
import { parseSitemap, hreflangFromLinkHeader } from "./sitemap";
import { checkHreflangCode } from "./hreflangCodes";
import { localizationFindings, pageMarket, RTL_LANGS, SECTION_NAMES, sectionsInOtherLanguage, switcherFindings } from "./localize";
import { issue, LEVEL_ORDER, LEVEL_WEIGHT, type Issue, type Level, type T2 } from "./issues";

export const MAX_PAGES = 12;
export const REPORT_VERSION = 3;
export type { Issue, Level };

export type Loaded = {
  requested: string;
  fetched: FetchedPage | null;
  scan: ScannedPage | null;
  contentLang: Lang;
  loop?: boolean;
};

export type PageReport = {
  url: string;
  requested: string;
  status: number;
  redirects: number;
  htmlLang: string | null;
  contentLang: Lang;
  hreflang: { lang: string; href: string; source: "html" | "header" | "sitemap" }[];
  canonical: string | null;
  noindex: boolean;
  robotsBlocked: boolean;
  englishOnFrench: number;
  /** Zones de la page dans l'autre langue (v3) : nav, header, footer, form, main. */
  sectionsInOtherLanguage?: string[];
};

export type SiteExtras = {
  /** Adresse finale de l'accueil avec un navigateur français, puis anglais (v3). */
  langRedirect?: { fr: string; en: string } | null;
  robots: Robots | null;
  sitemap: { found: boolean; urls: { loc: string; alternates: { lang: string; href: string }[] }[] } | null;
};

export type BilingualReport = {
  version: number;
  site: string;
  checkedAt: string;
  score: number;
  pages: PageReport[];
  issues: Issue[];
  summary: {
    frenchPages: number;
    englishPages: number;
    otherPages: number;
    byLevel: Record<Level, number>;
  };
  hreflangSources: { html: boolean; header: boolean; sitemap: boolean };
  disclaimer: T2;
};

const base = (lang: string | null | undefined) => (lang || "").toLowerCase().split("-")[0];
const LANG_NAME: Record<string, T2> = { fr: { fr: "français", en: "French" }, en: { fr: "anglais", en: "English" } };

/** Langue dominante d'une page, d'après ses blocs de texte. */
export function pageLanguage(scan: ScannedPage): Lang {
  let fr = 0;
  let en = 0;
  for (const b of scan.blocks) {
    const l = detectLang(b.text);
    const weight = b.kind === "paragraph" || b.kind === "heading" ? 2 : 1;
    if (l === "fr") fr += weight;
    if (l === "en") en += weight;
  }
  if (fr === 0 && en === 0) return "unknown";
  return fr >= en ? "fr" : "en";
}

/** Blocs dans l'autre langue que celle de la page. */
export function foreignBlocks(scan: ScannedPage, pageLang: "fr" | "en"): TextBlock[] {
  const other: Lang = pageLang === "fr" ? "en" : "fr";
  return scan.blocks.filter((b) => detectLang(b.text) === other);
}

function sameSite(a: string, b: string): boolean {
  try {
    return new URL(a).hostname.replace(/^www\./, "") === new URL(b).hostname.replace(/^www\./, "");
  } catch {
    return false;
  }
}

export const normalize = (u: string) => {
  try {
    const url = new URL(u);
    url.hash = "";
    url.search = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
};

const stripHash = (u: string) => u.split("#")[0];

const SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|avif|svg|zip|mp4|mp3|docx?|xlsx?|pptx?|css|js|json|xml|ico)$/i;

/** Choisit les pages à lire : hreflang d'abord, puis liens internes, /fr et /en en tête. */
export function pickPages(start: string, scan: ScannedPage, extraHreflang: string[] = [], limit = MAX_PAGES): string[] {
  // Adresses gardées telles quelles (sans ancre) : les normaliser ferait croire à des redirections.
  const out: string[] = [start];
  const keys = new Set<string>([normalize(start)]);
  const add = (u: string) => {
    let clean: string;
    try {
      const url = new URL(u);
      url.hash = "";
      clean = url.toString();
      if (out.length >= limit || keys.has(normalize(clean)) || !sameSite(start, clean) || SKIP_EXT.test(url.pathname)) return;
    } catch {
      return;
    }
    keys.add(normalize(clean));
    out.push(clean);
  };
  for (const h of scan.hreflang) add(h.href);
  for (const h of extraHreflang) add(h);
  const langFirst = [...scan.links].sort((a, b) => {
    const score = (u: string) => (/\/(fr|en)(\/|$)|[?&](lang|hl)=/i.test(u) ? 0 : 1);
    return score(a) - score(b);
  });
  for (const l of langFirst) add(l);
  return out;
}

/** hreflang d'une page, toutes sources confondues. */
function hreflangOf(p: Loaded, extras: SiteExtras): PageReport["hreflang"] {
  if (!p.fetched || !p.scan) return [];
  const out: PageReport["hreflang"] = p.scan.hreflang.map((h) => ({ ...h, source: "html" as const }));
  for (const h of hreflangFromLinkHeader(p.fetched.headers?.link, p.fetched.url)) out.push({ ...h, source: "header" });
  const fromMap = extras.sitemap?.urls.find((u) => normalize(u.loc) === normalize(p.fetched!.url));
  for (const h of fromMap?.alternates ?? []) out.push({ ...h, source: "sitemap" });
  return out;
}

function noindexSource(p: Loaded): string | null {
  const header = String(p.fetched?.headers?.["x-robots-tag"] ?? "").toLowerCase();
  if (/\bnoindex\b/.test(header)) return "X-Robots-Tag";
  if (p.scan?.robotsMeta && /\bnoindex\b/.test(p.scan.robotsMeta)) return '<meta name="robots">';
  return null;
}

export function analyse(start: string, loaded: Loaded[], extras: SiteExtras = { robots: null, sitemap: null }): BilingualReport {
  const issues: Issue[] = [];
  const byUrl = new Map<string, Loaded>();
  for (const p of loaded) {
    if (p.fetched) byUrl.set(normalize(p.fetched.url), p);
    byUrl.set(normalize(p.requested), p);
  }
  const pages: PageReport[] = [];
  const sources = { html: false, header: false, sitemap: false };
  const hreflangByPage = new Map<Loaded, PageReport["hreflang"]>();

  for (const p of loaded) {
    if (p.loop) {
      issues.push(issue("redirect_loop", {}, { page: normalize(p.requested) }));
      continue;
    }
    if (!p.fetched || !p.scan) continue;
    const url = normalize(p.fetched.url);
    const hl = hreflangOf(p, extras);
    hreflangByPage.set(p, hl);
    for (const h of hl) sources[h.source] = true;
    const declared = base(p.scan.htmlLang);
    const noindex = noindexSource(p);
    const blocked = extras.robots ? isBlocked(extras.robots, p.fetched.url) : false;
    let englishOnFrench = 0;
    let sectionsOther: string[] = [];

    if (p.fetched.redirects.length > 1) {
      issues.push(issue("redirect_chain", { hops: p.fetched.redirects.length }, { page: normalize(p.requested) }));
    }

    if (p.fetched.status >= 400) {
      issues.push(issue("page_error", { status: p.fetched.status }, { page: url }));
    } else {
      const suggest = p.contentLang === "en" ? "en-CA" : "fr-CA";
      if (!declared) {
        issues.push(issue("missing_html_lang", { suggest }, { page: url }));
      } else if ((p.contentLang === "fr" || p.contentLang === "en") && (declared === "fr" || declared === "en") && declared !== p.contentLang) {
        issues.push(
          issue("wrong_html_lang", { declared: p.scan.htmlLang ?? "", detected: LANG_NAME[p.contentLang], suggest }, { page: url })
        );
      }

      if (hl.length && noindex) issues.push(issue("noindex_in_set", { source: noindex }, { page: url }));
      if (blocked) issues.push(issue("robots_blocked", { path: new URL(p.fetched.url).pathname }, { page: url }));

      // Canonique contre hreflang.
      const canonical = p.scan.canonical ? normalize(p.scan.canonical) : null;
      if (hl.length && canonical && canonical !== url) {
        const other = hl.find((h) => normalize(h.href) === canonical && h.lang !== "x-default");
        if (other && base(other.lang) !== (declared || p.contentLang)) {
          issues.push(issue("canonical_other_language", { lang: other.lang, target: canonical, self: p.fetched.url }, { page: url }));
        } else {
          issues.push(issue("canonical_elsewhere", { target: canonical, self: p.fetched.url }, { page: url }));
        }
      }

      // Codes hreflang.
      for (const h of hl) {
        const check = checkHreflangCode(h.lang);
        if (!check.valid) {
          issues.push(
            issue(
              "invalid_hreflang_code",
              {
                lang: h.lang,
                suggestion: check.suggestion
                  ? { fr: ` : « ${check.suggestion} »`, en: `: "${check.suggestion}"` }
                  : { fr: " (ex. fr-CA, en-CA)", en: " (e.g. fr-CA, en-CA)" },
              },
              { page: url }
            )
          );
        }
      }

      // Écriture de droite à gauche sans dir="rtl".
      if (RTL_LANGS.has(declared) && p.scan.dir !== "rtl") issues.push(issue("rtl_missing_dir", { lang: declared }, { page: url }));
      // Script qui change la langue tout seul (une fois pour le site).
      if (p.scan.autoLangScript && !issues.some((i) => i.code === "auto_language_script")) {
        issues.push(issue("auto_language_script", {}, { page: url }));
      }
      // Contenu non adapté au marché (prix, dates, unités, mots, téléphone).
      const market = pageMarket(p.scan.htmlLang, p.fetched.url);
      for (const f of localizationFindings(p.scan.blocks, p.contentLang, market, p.scan.telLinks)) {
        issues.push(issue(f.code, f.ctx ?? {}, { page: url, examples: f.examples }));
      }
      // Zones dans l'autre langue (menu, en-tête, pied de page, formulaire, texte).
      if (p.contentLang === "fr" || p.contentLang === "en") {
        const other = sectionsInOtherLanguage(p.scan, p.contentLang);
        if (other.length) {
          sectionsOther = other;
          issues.push(
            issue(
              "section_in_other_language",
              { sections: { fr: other.map((n) => SECTION_NAMES[n].fr).join(", "), en: other.map((n) => SECTION_NAMES[n].en).join(", ") } },
              { page: url, level: other.includes("form") || other.includes("nav") ? "critical" : "important" }
            )
          );
        }
      }

      // Texte anglais sur une page française.
      if (p.contentLang === "fr") {
        const foreign = foreignBlocks(p.scan, "fr");
        englishOnFrench = foreign.length;
        if (foreign.length) {
          const important = foreign.filter((b) => ["button", "link", "label", "field", "title", "description", "heading"].includes(b.kind));
          issues.push(
            issue(
              "english_on_french_page",
              {
                count: foreign.length,
                detail: important.length
                  ? { fr: `, dont ${important.length} bouton(s), lien(s), titre(s) ou champ(s)`, en: `, including ${important.length} button(s), link(s), heading(s) or field(s)` }
                  : "",
              },
              {
                page: url,
                level: important.length ? "critical" : "important",
                examples: [...important, ...foreign.filter((b) => !important.includes(b))].slice(0, 30),
              }
            )
          );
        }
      }
    }

    pages.push({
      url,
      requested: normalize(p.requested),
      status: p.fetched.status,
      redirects: p.fetched.redirects.length,
      htmlLang: p.scan.htmlLang,
      contentLang: p.contentLang,
      hreflang: hl,
      canonical: p.scan.canonical,
      noindex: Boolean(noindex),
      robotsBlocked: blocked,
      englishOnFrench,
      ...(sectionsOther.length ? { sectionsInOtherLanguage: sectionsOther } : {}),
    });
  }

  const ok = loaded.filter((p) => p.fetched && p.fetched.status < 400);
  const fr = ok.filter((p) => p.contentLang === "fr");
  const en = ok.filter((p) => p.contentLang === "en");

  if (ok.length && !fr.length) issues.push(issue("no_french_page"));

  const bilingual = fr.length > 0 && en.length > 0;
  const withHreflang = ok.filter((p) => (hreflangByPage.get(p) ?? []).length > 0);
  if (bilingual && !withHreflang.length) issues.push(issue("no_hreflang"));

  // Sélecteur de langue de l'accueil (site bilingue ou avec hreflang).
  const home = ok[0];
  if (home?.scan && (bilingual || withHreflang.length)) {
    const homeUrl = normalize(home.fetched!.url);
    for (const f of switcherFindings(home.scan)) issues.push(issue(f.code, {}, { page: homeUrl, ...(f.examples.length ? { examples: f.examples } : {}) }));
  }
  // Redirection selon la langue du navigateur.
  if (extras.langRedirect && normalize(extras.langRedirect.fr) !== normalize(extras.langRedirect.en)) {
    issues.push(issue("accept_language_redirect", { fr: extras.langRedirect.fr, en: extras.langRedirect.en }, { page: normalize(start) }));
  }

  for (const p of withHreflang) {
    const url = normalize(p.fetched!.url);
    const hl = hreflangByPage.get(p) ?? [];
    const selfLang = base(p.scan!.htmlLang) || p.contentLang;
    if (!hl.some((h) => h.lang === "x-default") && !issues.some((i) => i.code === "missing_x_default")) {
      issues.push(issue("missing_x_default", {}, { page: url }));
    }
    if (!hl.some((h) => normalize(h.href) === url)) {
      issues.push(issue("hreflang_missing_self", { lang: selfLang, self: p.fetched!.url }, { page: url }));
    }
    const done = new Set<string>();
    for (const h of hl) {
      if (h.lang === "x-default" || done.has(h.lang + h.href)) continue;
      done.add(h.lang + h.href);
      const target = byUrl.get(normalize(h.href));
      if (!target) continue;
      if (target.loop) continue;
      if (!target.fetched) continue;
      if (target.fetched.status >= 400) {
        issues.push(issue("hreflang_target_error", { lang: h.lang, status: target.fetched.status }, { page: url }));
        continue;
      }
      if (target.fetched.redirects.length && stripHash(target.requested) === stripHash(h.href)) {
        issues.push(issue("hreflang_to_redirect", { lang: h.lang, target: normalize(h.href) }, { page: url }));
      }
      const targetUrl = normalize(target.fetched.url);
      if (targetUrl !== url) {
        const back = (hreflangByPage.get(target) ?? []).some((x) => normalize(x.href) === url || normalize(x.href) === normalize(p.requested));
        if (!back) issues.push(issue("hreflang_not_reciprocal", { lang: h.lang, target: targetUrl, selfLang, self: p.fetched!.url }, { page: url }));
      }
      const tl = target.contentLang;
      if ((tl === "fr" || tl === "en") && (base(h.lang) === "fr" || base(h.lang) === "en") && base(h.lang) !== tl) {
        issues.push(issue("hreflang_wrong_language", { lang: h.lang, detected: LANG_NAME[tl] }, { page: url }));
      }
    }
  }

  if (bilingual && withHreflang.length) {
    for (const p of [...fr, ...en]) {
      const want = p.contentLang === "fr" ? "en" : "fr";
      if (!(hreflangByPage.get(p) ?? []).some((h) => base(h.lang) === want)) {
        issues.push(
          issue(
            "missing_counterpart",
            {
              from: want === "en" ? { fr: "française", en: "French" } : { fr: "anglaise", en: "English" },
              to: want === "en" ? { fr: "anglaise", en: "English" } : { fr: "française", en: "French" },
            },
            { page: normalize(p.fetched!.url) }
          )
        );
      }
    }
  }

  if (fr.length) {
    const style = (u: string) => {
      const url = new URL(u);
      if (/^fr\./i.test(url.hostname)) return "subdomain";
      if (/^\/fr(\/|$)/i.test(url.pathname)) return "folder";
      if (/[?&](lang|hl)=fr/i.test(url.search)) return "parameter";
      return "none";
    };
    if (new Set(fr.map((p) => style(p.fetched!.url))).size > 1) issues.push(issue("mixed_french_urls"));
  }

  if (extras.sitemap && !extras.sitemap.found) issues.push(issue("sitemap_missing"));
  if (extras.sitemap?.found && bilingual && !extras.sitemap.urls.some((u) => u.alternates.length)) {
    issues.push(issue("sitemap_no_alternates"));
  }
  const srcNames = [
    sources.html ? { fr: "le HTML", en: "the HTML" } : null,
    sources.header ? { fr: "l'en-tête HTTP Link", en: "the HTTP Link header" } : null,
    sources.sitemap ? { fr: "le plan du site", en: "the sitemap" } : null,
  ].filter(Boolean) as T2[];
  if (srcNames.length) {
    issues.push(
      issue("hreflang_sources", {
        sources: { fr: srcNames.map((s) => s.fr).join(", "), en: srcNames.map((s) => s.en).join(", ") },
      })
    );
  }

  // Un même problème sur une même page ne compte qu'une fois.
  const seenIssues = new Set<string>();
  const unique = issues.filter((i) => {
    const key = `${i.code}|${i.page ?? ""}|${i.problem.en}`;
    if (seenIssues.has(key)) return false;
    seenIssues.add(key);
    return true;
  });
  issues.length = 0;
  issues.push(...unique);
  issues.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  const byLevel: Record<Level, number> = { critical: 0, important: 0, improvement: 0, info: 0 };
  for (const i of issues) byLevel[i.level]++;
  const penalty = issues.reduce((sum, i) => sum + LEVEL_WEIGHT[i.level], 0);

  return {
    version: REPORT_VERSION,
    site: normalize(start),
    checkedAt: new Date().toISOString(),
    score: Math.max(0, 100 - penalty),
    pages,
    issues,
    summary: { frenchPages: fr.length, englishPages: en.length, otherPages: ok.length - fr.length - en.length, byLevel },
    hreflangSources: sources,
    disclaimer: {
      fr: "Aide pour repérer les erreurs de langue et de balises internationales. Ce n'est pas un avis juridique sur la Charte de la langue française ni sur la Loi 25.",
      en: "A helper to spot language and international tag errors. It is not legal advice on Quebec's Charter of the French language or Law 25.",
    },
  };
}

async function load(url: string): Promise<Loaded> {
  try {
    const fetched = await safeFetch(url);
    if (!/html|xml/i.test(fetched.contentType) && fetched.status < 400) {
      return { requested: url, fetched: null, scan: null, contentLang: "unknown" };
    }
    const scan = scanHtml(fetched.body, fetched.url);
    return { requested: url, fetched, scan, contentLang: pageLanguage(scan) };
  } catch (error) {
    return { requested: url, fetched: null, scan: null, contentLang: "unknown", loop: error instanceof RedirectLoop };
  }
}

async function loadExtras(origin: string): Promise<SiteExtras> {
  let robots: Robots | null = null;
  try {
    const r = await safeFetch(`${origin}/robots.txt`);
    if (r.status < 400 && /text\/plain/i.test(r.contentType)) robots = parseRobots(r.body);
  } catch {
    robots = null;
  }
  const candidates = [...(robots?.sitemaps ?? []).filter((s) => sameSite(origin, s)), `${origin}/sitemap.xml`];
  for (const candidate of candidates.slice(0, 2)) {
    try {
      const res = await safeFetch(candidate);
      if (res.status >= 400) continue;
      let info = parseSitemap(res.body);
      if (info.isIndex && info.children.length) {
        const child = info.children.find((c) => sameSite(origin, c));
        if (child) {
          const sub = await safeFetch(child);
          if (sub.status < 400) info = parseSitemap(sub.body);
        }
      }
      return { robots, sitemap: { found: true, urls: info.urls.slice(0, 2000) } };
    } catch {
      /* essayer le suivant */
    }
  }
  return { robots, sitemap: { found: false, urls: [] } };
}

/** Lance le diagnostic complet (réseau). */
export async function runBilingualCheck(rawUrl: string): Promise<BilingualReport> {
  const startUrl = checkUrl(/^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`).toString();
  const first = await safeFetch(startUrl);
  const firstScan = scanHtml(first.body, first.url);
  const loaded: Loaded[] = [{ requested: startUrl, fetched: first, scan: firstScan, contentLang: pageLanguage(firstScan) }];
  const extras = await loadExtras(new URL(first.url).origin);
  // Même accueil avec un navigateur français puis anglais : la redirection change-t-elle ?
  try {
    const [frHome, enHome] = await Promise.all([
      safeFetch(startUrl, { acceptLanguage: "fr-CA,fr;q=0.9" }),
      safeFetch(startUrl, { acceptLanguage: "en-US,en;q=0.9" }),
    ]);
    extras.langRedirect = { fr: frHome.url, en: enHome.url };
  } catch {
    extras.langRedirect = null;
  }

  const headerHreflang = hreflangFromLinkHeader(first.headers.link, first.url).map((h) => h.href);
  const mapEntry = extras.sitemap?.urls.find((u) => normalize(u.loc) === normalize(first.url));
  const others = pickPages(first.url, firstScan, [...headerHreflang, ...(mapEntry?.alternates.map((a) => a.href) ?? [])]).slice(1);
  for (let i = 0; i < others.length; i += 4) {
    loaded.push(...(await Promise.all(others.slice(i, i + 4).map(load))));
  }

  return analyse(first.url, loaded, extras);
}
