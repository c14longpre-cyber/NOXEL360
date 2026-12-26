const base = (c) => String(c ?? "").toLowerCase().split(/[-_]/)[0];
export function versionsMap(pages) {
    const langs = new Set();
    for (const p of pages) {
        const own = p.contentLang === "fr" || p.contentLang === "en" ? p.contentLang : base(p.htmlLang);
        if (own)
            langs.add(own);
        for (const h of p.hreflang)
            if (h.lang !== "x-default")
                langs.add(base(h.lang));
    }
    const list = [...langs].sort();
    return {
        langs: list,
        rows: pages.map((p) => {
            const own = p.contentLang === "fr" || p.contentLang === "en" ? p.contentLang : base(p.htmlLang);
            const has = {};
            for (const l of list)
                has[l] = l === own || p.hreflang.some((h) => base(h.lang) === l);
            return { url: p.url, has };
        }),
    };
}
