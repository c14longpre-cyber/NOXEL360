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
};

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

  return { htmlLang: htmlLang ? htmlLang.toLowerCase() : null, hreflang, canonical, title, description, blocks, links, robotsMeta };
}
