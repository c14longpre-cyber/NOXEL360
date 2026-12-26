/**
 * NOXEL NEXUS — vérificateur de site bilingue (idées 7 et 8 du doc NEXUS).
 *
 * À partir d'une adresse, lit au plus MAX_PAGES pages du même site (la page
 * de départ, ses versions hreflang et ses liens internes) et repère :
 *   - les balises lang et hreflang absentes, fausses ou non réciproques ;
 *   - les pages françaises sans page anglaise, et l'inverse ;
 *   - le texte resté en anglais sur une page française (boutons, liens,
 *     titres, champs…), avec une liste de correctifs.
 * C'est une aide pour repérer, pas un avis juridique sur la Charte de la
 * langue française ni sur la Loi 25.
 */
import { safeFetch, checkUrl, type FetchedPage } from "./safeFetch";
import { scanHtml, type ScannedPage, type TextBlock } from "./htmlScan";
import { detectLang, type Lang } from "./langDetect";

export const MAX_PAGES = 12;

type Text2 = { fr: string; en: string };

export type Issue = {
  severity: "high" | "medium" | "low";
  code: string;
  page?: string;
  message: Text2;
  fix: Text2;
  examples?: { kind: TextBlock["kind"]; text: string }[];
};

export type PageReport = {
  url: string;
  status: number;
  htmlLang: string | null;
  contentLang: Lang;
  hreflang: { lang: string; href: string }[];
  englishOnFrench: number;
};

export type BilingualReport = {
  site: string;
  checkedAt: string;
  score: number;
  pages: PageReport[];
  issues: Issue[];
  summary: { frenchPages: number; englishPages: number; otherPages: number };
  disclaimer: Text2;
};

type Loaded = { fetched: FetchedPage; scan: ScannedPage; contentLang: Lang };

const base = (lang: string | null | undefined) => (lang || "").toLowerCase().split("-")[0];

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

/** Blocs dans l'autre langue que celle de la page (idée 8). */
export function foreignBlocks(scan: ScannedPage, pageLang: "fr" | "en"): TextBlock[] {
  const other: Lang = pageLang === "fr" ? "en" : "fr";
  return scan.blocks.filter((b) => detectLang(b.text) === other);
}

function sameSite(a: string, b: string): boolean {
  try {
    const ha = new URL(a).hostname.replace(/^www\./, "");
    const hb = new URL(b).hostname.replace(/^www\./, "");
    return ha === hb;
  } catch {
    return false;
  }
}

const normalize = (u: string) => {
  try {
    const url = new URL(u);
    url.hash = "";
    url.search = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return u;
  }
};

const SKIP_EXT = /\.(pdf|jpe?g|png|gif|webp|avif|svg|zip|mp4|mp3|docx?|xlsx?|pptx?|css|js|json|xml|ico)$/i;

/** Choisit les pages à lire : hreflang d'abord, puis liens internes, /fr et /en en tête. */
export function pickPages(start: string, scan: ScannedPage, limit = MAX_PAGES): string[] {
  const out: string[] = [normalize(start)];
  const add = (u: string) => {
    const n = normalize(u);
    if (out.length >= limit || out.includes(n) || !sameSite(start, n) || SKIP_EXT.test(new URL(n).pathname)) return;
    out.push(n);
  };
  for (const h of scan.hreflang) add(h.href);
  const langFirst = [...scan.links].sort((a, b) => {
    const score = (u: string) => (/\/(fr|en)(\/|$)|[?&](lang|hl)=/i.test(u) ? 0 : 1);
    return score(a) - score(b);
  });
  for (const l of langFirst) add(l);
  return out;
}

export function analyse(start: string, loaded: Loaded[]): BilingualReport {
  const issues: Issue[] = [];
  const byUrl = new Map(loaded.map((p) => [normalize(p.fetched.url), p]));
  const pages: PageReport[] = [];

  for (const p of loaded) {
    const url = normalize(p.fetched.url);
    const declared = base(p.scan.htmlLang);
    let englishOnFrench = 0;

    if (p.fetched.status >= 400) {
      issues.push({
        severity: "medium",
        code: "page_error",
        page: url,
        message: { fr: `La page répond avec le code ${p.fetched.status}.`, en: `The page answers with status ${p.fetched.status}.` },
        fix: { fr: "Corriger le lien ou rétablir la page.", en: "Fix the link or restore the page." },
      });
    } else {
      if (!declared) {
        issues.push({
          severity: "high",
          code: "missing_html_lang",
          page: url,
          message: { fr: "La balise <html> n'indique pas la langue (attribut lang).", en: "The <html> tag does not declare a language (lang attribute)." },
          fix: {
            fr: `Ajouter lang="${p.contentLang === "en" ? "en-CA" : "fr-CA"}" sur la balise <html>.`,
            en: `Add lang="${p.contentLang === "en" ? "en-CA" : "fr-CA"}" to the <html> tag.`,
          },
        });
      } else if ((p.contentLang === "fr" || p.contentLang === "en") && declared !== p.contentLang && (declared === "fr" || declared === "en")) {
        issues.push({
          severity: "high",
          code: "wrong_html_lang",
          page: url,
          message: {
            fr: `La page est déclarée en « ${p.scan.htmlLang} » mais son texte est surtout en ${p.contentLang === "fr" ? "français" : "anglais"}.`,
            en: `The page declares "${p.scan.htmlLang}" but its text is mostly ${p.contentLang === "fr" ? "French" : "English"}.`,
          },
          fix: { fr: `Mettre lang="${p.contentLang}-CA" sur cette page.`, en: `Set lang="${p.contentLang}-CA" on this page.` },
        });
      }

      // Idée 8 : texte dans l'autre langue.
      if (p.contentLang === "fr") {
        const foreign = foreignBlocks(p.scan, "fr");
        englishOnFrench = foreign.length;
        if (foreign.length) {
          const important = foreign.filter((b) => ["button", "link", "label", "field", "title", "description", "heading"].includes(b.kind));
          issues.push({
            severity: important.length ? "high" : "medium",
            code: "english_on_french_page",
            page: url,
            message: {
              fr: `${foreign.length} texte(s) en anglais sur cette page en français${important.length ? `, dont ${important.length} bouton(s), lien(s), titre(s) ou champ(s)` : ""}.`,
              en: `${foreign.length} English text(s) on this French page${important.length ? `, including ${important.length} button(s), link(s), heading(s) or field(s)` : ""}.`,
            },
            fix: {
              fr: "Traduire ces textes en français. Les boutons, liens et formulaires comptent le plus pour le visiteur.",
              en: "Translate these texts into French. Buttons, links and forms matter most to visitors.",
            },
            examples: [...important, ...foreign.filter((b) => !important.includes(b))].slice(0, 30),
          });
        }
      }
    }

    pages.push({
      url,
      status: p.fetched.status,
      htmlLang: p.scan.htmlLang,
      contentLang: p.contentLang,
      hreflang: p.scan.hreflang,
      englishOnFrench,
    });
  }

  const ok = loaded.filter((p) => p.fetched.status < 400);
  const fr = ok.filter((p) => p.contentLang === "fr");
  const en = ok.filter((p) => p.contentLang === "en");

  if (ok.length && !fr.length) {
    issues.push({
      severity: "high",
      code: "no_french_page",
      message: { fr: "Aucune page en français trouvée parmi les pages lues.", en: "No French page found among the pages read." },
      fix: {
        fr: "Publier une version française des pages principales (accueil, services, contact, conditions, confidentialité).",
        en: "Publish a French version of the main pages (home, services, contact, terms, privacy).",
      },
    });
  }

  const bilingual = fr.length > 0 && en.length > 0;
  const withHreflang = ok.filter((p) => p.scan.hreflang.length > 0);

  if (bilingual && !withHreflang.length) {
    issues.push({
      severity: "high",
      code: "no_hreflang",
      message: {
        fr: "Le site a des pages en français et en anglais, mais aucune balise hreflang ne les relie.",
        en: "The site has French and English pages, but no hreflang tag links them.",
      },
      fix: {
        fr: 'Dans le <head> de chaque page, ajouter <link rel="alternate" hreflang="fr-CA" href="…"> et hreflang="en-CA" vers les deux versions, plus hreflang="x-default".',
        en: 'In each page <head>, add <link rel="alternate" hreflang="fr-CA" href="…"> and hreflang="en-CA" to both versions, plus hreflang="x-default".',
      },
    });
  }

  for (const p of withHreflang) {
    const url = normalize(p.fetched.url);
    const langs = p.scan.hreflang.map((h) => base(h.lang));
    if (!p.scan.hreflang.some((h) => h.lang === "x-default") && !issues.some((i) => i.code === "missing_x_default")) {
      issues.push({
        severity: "low",
        code: "missing_x_default",
        page: url,
        message: { fr: "Pas de hreflang « x-default ».", en: 'No "x-default" hreflang.' },
        fix: {
          fr: 'Ajouter hreflang="x-default" vers la page à montrer quand la langue du visiteur est inconnue.',
          en: 'Add hreflang="x-default" pointing to the page shown when the visitor language is unknown.',
        },
      });
    }
    if (!langs.includes(base(p.scan.htmlLang) || p.contentLang)) {
      issues.push({
        severity: "medium",
        code: "hreflang_missing_self",
        page: url,
        message: { fr: "Les balises hreflang ne listent pas la page elle-même.", en: "The hreflang tags do not list the page itself." },
        fix: { fr: "Chaque page doit se lister elle-même dans ses balises hreflang.", en: "Each page must list itself in its hreflang tags." },
      });
    }
    for (const h of p.scan.hreflang) {
      if (h.lang === "x-default") continue;
      const target = byUrl.get(normalize(h.href));
      if (!target) continue;
      if (target.fetched.status >= 400) {
        issues.push({
          severity: "high",
          code: "hreflang_broken",
          page: url,
          message: { fr: `Le hreflang « ${h.lang} » mène à une page en erreur (${target.fetched.status}).`, en: `The "${h.lang}" hreflang leads to an error page (${target.fetched.status}).` },
          fix: { fr: "Corriger l'adresse du hreflang.", en: "Fix the hreflang address." },
        });
        continue;
      }
      const back = target.scan.hreflang.some((x) => normalize(x.href) === url);
      if (normalize(h.href) !== url && !back) {
        issues.push({
          severity: "medium",
          code: "hreflang_not_reciprocal",
          page: url,
          message: {
            fr: `La version « ${h.lang} » (${normalize(h.href)}) ne renvoie pas vers cette page.`,
            en: `The "${h.lang}" version (${normalize(h.href)}) does not link back to this page.`,
          },
          fix: {
            fr: "Les balises hreflang doivent être réciproques : chaque version liste toutes les autres.",
            en: "hreflang tags must be reciprocal: each version lists all the others.",
          },
        });
      }
      const targetLang = target.contentLang;
      if ((targetLang === "fr" || targetLang === "en") && base(h.lang) !== targetLang && (base(h.lang) === "fr" || base(h.lang) === "en")) {
        issues.push({
          severity: "medium",
          code: "hreflang_wrong_language",
          page: url,
          message: {
            fr: `Le hreflang « ${h.lang} » mène à une page surtout en ${targetLang === "fr" ? "français" : "anglais"}.`,
            en: `The "${h.lang}" hreflang leads to a page mostly in ${targetLang === "fr" ? "French" : "English"}.`,
          },
          fix: { fr: "Faire pointer chaque hreflang vers la page dans la bonne langue.", en: "Point each hreflang to the page in the right language." },
        });
      }
    }
  }

  // Pages sans leur version dans l'autre langue (d'après hreflang).
  if (bilingual && withHreflang.length) {
    for (const p of [...fr, ...en]) {
      const want = p.contentLang === "fr" ? "en" : "fr";
      if (!p.scan.hreflang.some((h) => base(h.lang) === want)) {
        issues.push({
          severity: "medium",
          code: want === "en" ? "french_page_without_english" : "english_page_without_french",
          page: normalize(p.fetched.url),
          message: {
            fr: want === "en" ? "Page française sans version anglaise reliée." : "Page anglaise sans version française reliée.",
            en: want === "en" ? "French page without a linked English version." : "English page without a linked French version.",
          },
          fix: {
            fr: `Publier la version ${want === "en" ? "anglaise" : "française"} et la relier par hreflang.`,
            en: `Publish the ${want === "en" ? "English" : "French"} version and link it with hreflang.`,
          },
        });
      }
    }
  }

  // Adresses : /fr, sous-domaine ou paramètre ? Signale un mélange.
  if (fr.length) {
    const style = (u: string) => {
      const url = new URL(u);
      if (/^fr\./i.test(url.hostname)) return "subdomain";
      if (/^\/fr(\/|$)/i.test(url.pathname)) return "folder";
      if (/[?&](lang|hl)=fr/i.test(url.search)) return "parameter";
      return "none";
    };
    const styles = new Set(fr.map((p) => style(p.fetched.url)));
    if (styles.size > 1) {
      issues.push({
        severity: "low",
        code: "mixed_french_urls",
        message: {
          fr: "Les pages françaises n'ont pas toutes le même genre d'adresse (/fr/, sous-domaine ou aucune marque).",
          en: "French pages do not all use the same kind of address (/fr/, subdomain or no marker).",
        },
        fix: {
          fr: "Choisir une seule façon, de préférence un dossier /fr/, et rediriger les anciennes adresses.",
          en: "Pick one pattern, ideally a /fr/ folder, and redirect the old addresses.",
        },
      });
    }
  }

  const weight = { high: 12, medium: 5, low: 2 } as const;
  const penalty = issues.reduce((sum, i) => sum + weight[i.severity], 0);
  const order = { high: 0, medium: 1, low: 2 } as const;
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    site: normalize(start),
    checkedAt: new Date().toISOString(),
    score: Math.max(0, 100 - penalty),
    pages,
    issues,
    summary: { frenchPages: fr.length, englishPages: en.length, otherPages: ok.length - fr.length - en.length },
    disclaimer: {
      fr: "Aide pour repérer le contenu sans version française et les erreurs de balises. Ce n'est pas un avis juridique sur la Charte de la langue française ni sur la Loi 25.",
      en: "A helper to spot content without a French version and tag errors. It is not legal advice on Quebec's Charter of the French language or Law 25.",
    },
  };
}

async function load(url: string): Promise<Loaded | null> {
  try {
    const fetched = await safeFetch(url);
    if (!/html|xml/i.test(fetched.contentType) && fetched.status < 400) return null;
    const scan = scanHtml(fetched.body, fetched.url);
    return { fetched, scan, contentLang: pageLanguage(scan) };
  } catch {
    return null;
  }
}

/** Lance la vérification complète (réseau). */
export async function runBilingualCheck(rawUrl: string): Promise<BilingualReport> {
  const startUrl = checkUrl(/^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`).toString();
  const first = await safeFetch(startUrl);
  const firstScan = scanHtml(first.body, first.url);
  const loaded: Loaded[] = [{ fetched: first, scan: firstScan, contentLang: pageLanguage(firstScan) }];

  const others = pickPages(first.url, firstScan).slice(1);
  // 4 pages à la fois au plus, pour rester poli avec le site du client.
  for (let i = 0; i < others.length; i += 4) {
    const batch = await Promise.all(others.slice(i, i + 4).map(load));
    for (const p of batch) if (p) loaded.push(p);
  }

  return analyse(first.url, loaded);
}
