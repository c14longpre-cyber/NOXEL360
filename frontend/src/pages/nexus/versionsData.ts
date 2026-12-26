/** NOXEL NEXUS — carte des versions (idée 7 de la v3), fonction pure testée sur son .js. */
export type Page = { url: string; contentLang: string; htmlLang: string | null; hreflang: { lang: string; href: string }[] };

const base = (c: string | null | undefined) => String(c ?? "").toLowerCase().split(/[-_]/)[0];

export function versionsMap(pages: Page[]): { langs: string[]; rows: { url: string; has: Record<string, boolean> }[] } {
  const langs = new Set<string>();
  for (const p of pages) {
    const own = p.contentLang === "fr" || p.contentLang === "en" ? p.contentLang : base(p.htmlLang);
    if (own) langs.add(own);
    for (const h of p.hreflang) if (h.lang !== "x-default") langs.add(base(h.lang));
  }
  const list = [...langs].sort();
  return {
    langs: list,
    rows: pages.map((p) => {
      const own = p.contentLang === "fr" || p.contentLang === "en" ? p.contentLang : base(p.htmlLang);
      const has: Record<string, boolean> = {};
      for (const l of list) has[l] = l === own || p.hreflang.some((h) => base(h.lang) === l);
      return { url: p.url, has };
    }),
  };
}
