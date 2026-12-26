/**
 * NOXEL NEXUS — lecture légère d'une page HTML (sans dépendance) : langue
 * déclarée, balises hreflang, canonique, titre, description et blocs de
 * texte visibles avec leur type (bouton, lien, titre, paragraphe…).
 */

export type Hreflang = { lang: string; href: string };

export type TextBlock = {
  kind: "title" | "description" | "heading" | "button" | "link" | "label" | "paragraph" | "field" | "other";
  text: string;
};

export type ScannedPage = {
  htmlLang: string | null;
  hreflang: Hreflang[];
  canonical: string | null;
  title: string;
  description: string;
  blocks: TextBlock[];
  links: string[];
  /** Contenu de <meta name="robots"> (ou googlebot), en minuscules. */
  robotsMeta: string | null;
  /** Attribut dir de <html> (ltr, rtl), en minuscules. */
  dir: string | null;
  /** Texte de chaque zone de la page, pour la langue par section (v3). */
  sections: Partial<Record<SectionName, string>>;
  /** Liens qui ressemblent à un sélecteur de langue (v3). */
  switcher: SwitcherLink[];
  /** Un script change la page selon la langue du navigateur (v3). */
  autoLangScript: boolean;
  /** Numéros des liens tel: (v3). */
  telLinks: string[];
};

export type SectionName = "nav" | "header" | "footer" | "form" | "main";

export type SwitcherLink = {
  text: string;
  href: string;
  /** Attribut hreflang ou lang sur le lien (aide les lecteurs d'écran). */
  hasLangAttr: boolean;
  /** Drapeau (emoji ou image) dans le lien. */
  flag: boolean;
  /** Le texte n'est qu'un code (FR, EN). */
  codeOnly: boolean;
  /** Langue active marquée (aria-current, classe active ou current). */
  current: boolean;
};

/** Noms et codes de langue qu'on voit dans les sélecteurs. */
const LANG_LABEL = /^(fr|en|es|de|it|nl|pt|ar|zh|ja|ko|fr-ca|en-ca|en-us|fr-fr|français|francais|english|anglais|español|espanol|deutsch|italiano|nederlands|português|portugues|العربية|中文|日本語|한국어)$/i;
const LANG_CODE = /^[a-z]{2}(-[a-z]{2})?$/i;
const FLAG_EMOJI = /[\u{1F1E6}-\u{1F1FF}]{2}/u;

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", hellip: "…",
  eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ucirc: "û",
  ugrave: "ù", icirc: "î", iuml: "ï", euml: "ë", laquo: "«", raquo: "»", ndash: "–", mdash: "—",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  if (!m) return null;
  return decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
}

const clean = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

export function scanHtml(html: string, baseUrl: string): ScannedPage {
  const head = html.slice(0, 200_000);
  const htmlTag = head.match(/<html\b[^>]*>/i)?.[0] ?? "";
  const htmlLang = attr(htmlTag, "lang");
  const dir = attr(htmlTag, "dir");

  // Script qui change la langue tout seul : lit la langue du navigateur et change d'adresse.
  let autoLangScript = false;
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    const code = m[1];
    if (/navigator\.(languages?|userLanguage)/.test(code) && /(location\.(href|replace|assign)\s*[=(]|window\.location\s*=)/.test(code)) {
      autoLangScript = true;
      break;
    }
  }

  const hreflang: Hreflang[] = [];
  let canonical: string | null = null;
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attr(tag, "rel") || "").toLowerCase();
    const href = attr(tag, "href");
    if (!href) continue;
    let abs: string;
    try {
      abs = new URL(href, baseUrl).toString();
    } catch {
      continue;
    }
    if (rel.split(/\s+/).includes("alternate")) {
      const lang = attr(tag, "hreflang");
      if (lang) hreflang.push({ lang: lang.toLowerCase(), href: abs });
    }
    if (rel.split(/\s+/).includes("canonical")) canonical = abs;
  }

  const title = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  let description = "";
  let robotsMeta: string | null = null;
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = (attr(tag, "name") || "").toLowerCase();
    if (name === "description") description = attr(tag, "content") || "";
    if (name === "robots" || name === "googlebot") {
      robotsMeta = [robotsMeta, (attr(tag, "content") || "").toLowerCase()].filter(Boolean).join(", ");
    }
  }

  // Corps sans scripts, styles, gabarits ni SVG.
  const body = (html.match(/<body\b[\s\S]*$/i)?.[0] ?? html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|iframe)\b[\s\S]*?<\/\1>/gi, " ");

  const blocks: TextBlock[] = [];
  const seen = new Set<string>();
  const push = (kind: TextBlock["kind"], text: string) => {
    const t = text.trim();
    if (t.length < 2 || t.length > 400 || seen.has(kind + t)) return;
    seen.add(kind + t);
    blocks.push({ kind, text: t });
  };
  if (title) push("title", title);
  if (description) push("description", description);

  const patterns: [RegExp, TextBlock["kind"]][] = [
    [/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi, "heading"],
    [/<button\b[^>]*>([\s\S]*?)<\/button>/gi, "button"],
    [/<a\b[^>]*>([\s\S]*?)<\/a>/gi, "link"],
    [/<label\b[^>]*>([\s\S]*?)<\/label>/gi, "label"],
    [/<(?:p|li|td|th|figcaption|blockquote|dd|dt)\b[^>]*>([\s\S]*?)<\/(?:p|li|td|th|figcaption|blockquote|dd|dt)>/gi, "paragraph"],
  ];
  for (const [re, kind] of patterns) {
    for (const m of body.matchAll(re)) push(kind, clean(m[1]));
  }
  for (const tag of body.match(/<(input|textarea)\b[^>]*>/gi) ?? []) {
    const type = (attr(tag, "type") || "").toLowerCase();
    const placeholder = attr(tag, "placeholder");
    if (placeholder) push("field", placeholder);
    if ((type === "submit" || type === "button") && attr(tag, "value")) push("button", attr(tag, "value") as string);
  }
  for (const tag of body.match(/<img\b[^>]*>/gi) ?? []) {
    const alt = attr(tag, "alt");
    if (alt) push("other", alt);
  }

  const links: string[] = [];
  for (const tag of body.match(/<a\b[^>]*>/gi) ?? []) {
    const href = attr(tag, "href");
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) continue;
    try {
      links.push(new URL(href, baseUrl).toString());
    } catch {
      /* lien mal formé : ignoré */
    }
  }

  const sections: Partial<Record<SectionName, string>> = {};
  for (const name of ["nav", "header", "footer", "form", "main"] as SectionName[]) {
    const parts: string[] = [];
    for (const m of body.matchAll(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "gi"))) parts.push(clean(m[1]));
    const text = parts.join(" ").trim().slice(0, 3000);
    if (text.length >= 3) sections[name] = text;
  }

  const switcher: SwitcherLink[] = [];
  const telLinks: string[] = [];
  for (const m of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const tag = `<a${m[1]}>`;
    const href = attr(tag, "href") || "";
    if (/^tel:/i.test(href)) {
      telLinks.push(href.slice(4).replace(/[^\d+]/g, ""));
      continue;
    }
    const inner = m[2];
    const text = clean(inner);
    const imgFlag = /<img\b[^>]*(flag|drapeau)[^>]*>/i.test(inner) || /\bflag\b|\bfi-[a-z]{2}\b/i.test(attr(tag, "class") || "");
    const emojiFlag = FLAG_EMOJI.test(text);
    const label = text.replace(FLAG_EMOJI, "").trim();
    const hasLangAttr = Boolean(attr(tag, "hreflang") || attr(tag, "lang"));
    if (!(LANG_LABEL.test(label) || (hasLangAttr && label.length <= 20) || ((imgFlag || emojiFlag) && label.length <= 20))) continue;
    const cls = (attr(tag, "class") || "").toLowerCase();
    switcher.push({
      text: label || text,
      href,
      hasLangAttr,
      flag: imgFlag || emojiFlag,
      codeOnly: LANG_CODE.test(label),
      current: attr(tag, "aria-current") !== null || /\b(active|current|selected)\b/.test(cls),
    });
    if (switcher.length >= 20) break;
  }

  return {
    htmlLang: htmlLang ? htmlLang.toLowerCase() : null,
    hreflang,
    canonical,
    title,
    description,
    blocks,
    links,
    robotsMeta,
    dir: dir ? dir.toLowerCase() : null,
    sections,
    switcher,
    autoLangScript,
    telLinks,
  };
}
