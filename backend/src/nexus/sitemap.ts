/**
 * NOXEL NEXUS — lecture d'un plan du site (sitemap.xml) : adresses et
 * versions linguistiques déclarées par <xhtml:link rel="alternate" hreflang>.
 */
import { decodeEntities } from "./htmlScan";

export type SitemapInfo = {
  isIndex: boolean;
  /** Sous-plans d'un index. */
  children: string[];
  urls: { loc: string; alternates: { lang: string; href: string }[] }[];
};

export function parseSitemap(xml: string): SitemapInfo {
  const isIndex = /<sitemapindex\b/i.test(xml);
  const children: string[] = [];
  const urls: SitemapInfo["urls"] = [];
  if (isIndex) {
    for (const m of xml.matchAll(/<sitemap\b[\s\S]*?<loc>\s*([^<]+?)\s*<\/loc>/gi)) children.push(decodeEntities(m[1]));
    return { isIndex, children, urls };
  }
  for (const block of xml.match(/<url\b[\s\S]*?<\/url>/gi) ?? []) {
    const loc = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i)?.[1];
    if (!loc) continue;
    const alternates: { lang: string; href: string }[] = [];
    for (const link of block.match(/<(?:xhtml:)?link\b[^>]*>/gi) ?? []) {
      const lang = link.match(/hreflang\s*=\s*["']([^"']+)["']/i)?.[1];
      const href = link.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
      if (lang && href) alternates.push({ lang: lang.toLowerCase(), href: decodeEntities(href) });
    }
    urls.push({ loc: decodeEntities(loc), alternates });
  }
  return { isIndex, children, urls };
}

/** hreflang d'un en-tête HTTP Link (ex. <https://x/fr/>; rel="alternate"; hreflang="fr"). */
export function hreflangFromLinkHeader(header: string | string[] | undefined, baseUrl: string): { lang: string; href: string }[] {
  const value = Array.isArray(header) ? header.join(",") : header || "";
  const out: { lang: string; href: string }[] = [];
  for (const part of value.split(/,(?=\s*<)/)) {
    const href = part.match(/<([^>]+)>/)?.[1];
    const rel = part.match(/rel\s*=\s*"?([^";]+)"?/i)?.[1] || "";
    const lang = part.match(/hreflang\s*=\s*"?([^";\s]+)"?/i)?.[1];
    if (!href || !lang || !/\balternate\b/i.test(rel)) continue;
    try {
      out.push({ lang: lang.toLowerCase(), href: new URL(href, baseUrl).toString() });
    } catch {
      /* adresse mal formée */
    }
  }
  return out;
}
