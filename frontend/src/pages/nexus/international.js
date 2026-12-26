/**
 * NOXEL NEXUS v3 — fonctions pures des 3 idées favorites de Christian (26 déc. 2026),
 * plus les idées qui s'y rattachent :
 *   - matrice des marchés + résultat « NEXUS Ready » (idées 2 et 15) : où le site est prêt à vendre ;
 *   - générateur de profil international + générateur de balises hreflang (idées 4 et 5) ;
 *   - simulateur de visiteur international (idée 1) : ce que NEXUS et lang.js montrent à un
 *     visiteur d'un marché donné, sans navigateur ni proxy par pays (rien de payant).
 * Testé par test/nexus-international.test.mjs sur le .js produit par tsc.
 */
import { MARKETS, marketByCode } from "../../nexus-core/markets.js";
const pick = (t, lang) => t[lang];
/* ------------------------------------------------------------------ */
/* Ciblage de chaque marché                                            */
/* ------------------------------------------------------------------ */
/** Pays de la balise hreflang de chaque marché, et langues obligatoires / utiles. */
export const MARKET_TARGETS = {
    "CA-QC": { country: "CA", required: ["fr"], optional: ["en"] },
    "CA-EN": { country: "CA", required: ["en"], optional: ["fr"] },
    "CA-NB": { country: "CA", required: ["fr", "en"], optional: [] },
    FR: { country: "FR", required: ["fr"], optional: [] },
    BE: { country: "BE", required: ["fr"], optional: ["nl"] },
    US: { country: "US", required: ["en"], optional: ["es"] },
};
const LANG_NAMES = {
    fr: { fr: "Français", en: "French" },
    en: { fr: "Anglais", en: "English" },
    nl: { fr: "Néerlandais", en: "Dutch" },
    es: { fr: "Espagnol", en: "Spanish" },
};
export const langName = (code, lang) => (LANG_NAMES[code] ? LANG_NAMES[code][lang] : code);
const base = (code) => String(code ?? "").toLowerCase().split(/[-_]/)[0];
/** Langues présentes sur le site : contenu détecté, lang déclaré ou hreflang. */
export function siteLanguages(report) {
    const langs = new Set();
    const codes = new Set();
    const pageLang = new Map();
    for (const p of report.pages) {
        const l = p.contentLang === "fr" || p.contentLang === "en" ? p.contentLang : base(p.htmlLang);
        if (l) {
            langs.add(l);
            pageLang.set(p.url, l);
        }
        if (p.htmlLang)
            codes.add(p.htmlLang.toLowerCase());
        for (const h of p.hreflang) {
            const c = h.lang.toLowerCase();
            if (c === "x-default")
                continue;
            codes.add(c);
            langs.add(base(c));
        }
    }
    return { langs, codes, pageLang };
}
export function marketMatrix(report, lang, codes = MARKETS.map((m) => m.code)) {
    const site = siteLanguages(report);
    return codes
        .map((c) => marketByCode(c))
        .filter((m) => Boolean(m))
        .map((m) => {
        const t = MARKET_TARGETS[m.code] ?? { country: m.code.slice(0, 2), required: [m.languages[0]], optional: [] };
        const missing = [];
        let present = 0;
        let targeted = 0;
        for (const l of t.required) {
            if (!site.langs.has(l)) {
                missing.push(lang === "fr" ? `aucune page en ${langName(l, "fr").toLowerCase()}` : `no page in ${langName(l, "en")}`);
                continue;
            }
            present++;
            const regional = `${l}-${t.country.toLowerCase()}`;
            if (site.codes.has(regional) || site.codes.has(l))
                targeted++;
            else
                missing.push(lang === "fr" ? `aucune balise ${l}-${t.country} ou ${l}` : `no ${l}-${t.country} or ${l} tag`);
        }
        const available = present === 0 ? "no" : present === t.required.length && targeted === t.required.length ? "yes" : "partial";
        // Problèmes critiques et importants des pages de ces langues, ou du site entier (sans page)
        const wanted = new Set([...t.required, ...t.optional]);
        const relevant = report.issues.filter((i) => (i.level === "critical" || i.level === "important") && (!i.page || wanted.has(site.pageLang.get(i.page) ?? "")));
        const critical = relevant.some((i) => i.level === "critical");
        const ready = available === "no" ? "not_ready" : available === "yes" && !critical ? "ready" : "partial";
        return {
            code: m.code,
            name: pick(m.name, lang),
            languages: [...t.required, ...t.optional].map((l) => langName(l, lang)),
            currency: m.currency,
            available,
            missing,
            problems: relevant.length,
            ready,
        };
    });
}
/** Une phrase « NEXUS Ready » : prêt pour…, partiellement pour…, pas encore pour… */
export function readinessSentence(rows, lang) {
    const names = (r) => rows.filter((x) => x.ready === r).map((x) => x.name);
    const list = (a) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join(", ")} ${lang === "fr" ? "et" : "and"} ${a[a.length - 1]}`);
    const ready = names("ready");
    const partial = names("partial");
    const not = names("not_ready");
    const parts = [];
    if (lang === "fr") {
        if (ready.length)
            parts.push(`prêt pour ${list(ready)}`);
        if (partial.length)
            parts.push(`partiellement prêt pour ${list(partial)}`);
        if (not.length)
            parts.push(`pas encore prêt pour ${list(not)}`);
        return parts.length ? `Votre site est ${parts.join(", ")}.` : "";
    }
    if (ready.length)
        parts.push(`ready for ${list(ready)}`);
    if (partial.length)
        parts.push(`partly ready for ${list(partial)}`);
    if (not.length)
        parts.push(`not ready yet for ${list(not)}`);
    return parts.length ? `Your site is ${parts.join(", ")}.` : "";
}
const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
/** Les 3 formats : balises HTML, bloc de sitemap XML, en-tête HTTP Link. */
export function hreflangTags(entries, xDefault) {
    const all = [...entries.filter((e) => e.hreflang && e.url)];
    if (xDefault)
        all.push({ hreflang: "x-default", url: xDefault });
    const html = all.map((e) => `<link rel="alternate" hreflang="${escAttr(e.hreflang)}" href="${escAttr(e.url)}" />`).join("\n");
    const links = all.map((e) => `    <xhtml:link rel="alternate" hreflang="${escAttr(e.hreflang)}" href="${escAttr(e.url)}" />`).join("\n");
    const sitemap = [
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
        ...entries.map((e) => `  <url>\n    <loc>${escAttr(e.url)}</loc>\n${links}\n  </url>`),
        `</urlset>`,
    ].join("\n");
    const header = `Link: ${all.map((e) => `<${e.url}>; rel="alternate"; hreflang="${e.hreflang}"`).join(", ")}`;
    return { html, sitemap, header };
}
/** Nettoie une adresse en https://hote (sans chemin). null si ce n'est pas une adresse. */
export function siteOrigin(input) {
    const raw = input.trim();
    if (!raw)
        return null;
    try {
        const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname))
            return null;
        return `https://${u.hostname.toLowerCase()}`;
    }
    catch {
        return null;
    }
}
function versionUrl(origin, locale, structure) {
    const l = locale.toLowerCase();
    if (structure === "subdomains") {
        const host = origin.replace(/^https:\/\//, "").replace(/^www\./, "");
        return `https://${l}.${host}/`;
    }
    return `${origin}/${l}/`;
}
export function internationalProfile(site, codes, structure, lang, withOptional = true) {
    const origin = siteOrigin(site);
    const markets = codes.map((c) => marketByCode(c)).filter((m) => Boolean(m));
    if (!origin || !markets.length)
        return null;
    const versions = [];
    for (const m of markets) {
        const t = MARKET_TARGETS[m.code];
        const langs = t ? [...t.required, ...(withOptional ? t.optional : [])] : [m.languages[0]];
        for (const l of langs) {
            const locale = `${l}-${t ? t.country : m.code.slice(0, 2)}`;
            const found = versions.find((v) => v.locale === locale);
            if (found)
                found.markets.push(m.code);
            else
                versions.push({ locale, lang: l, url: versionUrl(origin, locale, structure), markets: [m.code] });
        }
    }
    const xDefault = versions[0].url;
    const tags = hreflangTags(versions.map((v) => ({ hreflang: v.locale, url: v.url })), xDefault);
    const fr = lang === "fr";
    const pages = [
        fr ? "Accueil dans chaque version" : "Home page in each version",
        fr ? "Page de contact avec un numéro et une adresse au format du marché" : "Contact page with a phone number and address in the market's format",
        fr ? "Politique de confidentialité dans chaque langue" : "Privacy policy in each language",
        fr ? "Pages de services ou de produits, une par version" : "Service or product pages, one per version",
        fr ? "Sélecteur de langue avec le nom des langues (pas de drapeaux)" : "Language switcher showing language names (no flags)",
    ];
    if (markets.some((m) => m.code === "FR" || m.code === "BE"))
        pages.push(fr ? "Mentions légales (France, Belgique)" : "Legal notice page (France, Belgium)");
    if (markets.some((m) => m.currency !== markets[0].currency))
        pages.push(fr ? "Prix dans chaque devise, taxes comprises ou non selon le marché" : "Prices in each currency, with or without tax as the market expects");
    const human = [
        fr ? "Faire relire chaque version par une personne du marché (ton, mots, sens)" : "Have each version reviewed by someone from the market (tone, words, meaning)",
        fr ? "Vérifier les obligations légales avec une personne qualifiée : NEXUS fait une vérification technique, pas un avis juridique" : "Check legal duties with a qualified person: NEXUS does a technical check, not legal advice",
        fr ? "Ne pas rediriger automatiquement selon l'adresse IP : proposer la langue, laisser choisir" : "Do not redirect by IP address: suggest the language, let people choose",
    ];
    return {
        site: origin,
        structure,
        versions,
        xDefault,
        tags,
        markets: markets.map((m) => ({
            code: m.code,
            name: pick(m.name, lang),
            languages: (MARKET_TARGETS[m.code] ? [...MARKET_TARGETS[m.code].required, ...MARKET_TARGETS[m.code].optional] : m.languages).map((l) => langName(l, lang)),
            currency: m.currency,
            tone: pick(m.tone, lang),
            vocabulary: m.vocabulary.map((v) => pick(v, lang)),
            formats: m.formats,
            legal: m.legal.map((l) => pick(l, lang)),
        })),
        pagesToCreate: pages,
        humanChecks: human,
    };
}
/** Le profil en texte (Markdown simple) à remettre à un développeur ou un rédacteur. */
export function profileToMarkdown(p, lang) {
    const fr = lang === "fr";
    const out = [];
    out.push(`# ${fr ? "Profil international" : "International profile"} — ${p.site.replace(/^https:\/\//, "")}`, "");
    out.push(`## ${fr ? "Versions du site" : "Site versions"}`, "");
    for (const v of p.versions)
        out.push(`- ${v.locale} : ${v.url} (lang="${v.locale}")`);
    out.push(`- x-default : ${p.xDefault}`, "");
    out.push(`## ${fr ? "Balises hreflang (dans le <head> de chaque version)" : "hreflang tags (in the <head> of every version)"}`, "", "```html", p.tags.html, "```", "");
    out.push(`## ${fr ? "Ou dans le sitemap" : "Or in the sitemap"}`, "", "```xml", p.tags.sitemap, "```", "");
    out.push(`## ${fr ? "Ou en en-tête HTTP" : "Or as an HTTP header"}`, "", "```", p.tags.header, "```", "");
    for (const m of p.markets) {
        out.push(`## ${m.name}`, "");
        out.push(`- ${fr ? "Langues" : "Languages"} : ${m.languages.join(", ")}`);
        out.push(`- ${fr ? "Devise" : "Currency"} : ${m.currency}`);
        out.push(`- ${fr ? "Formats" : "Formats"} : ${m.formats.date} · ${m.formats.time} · ${m.formats.price} · ${m.formats.phone} · ${m.formats.postalCode}`);
        out.push(`- ${fr ? "Ton" : "Tone"} : ${m.tone}`);
        for (const v of m.vocabulary)
            out.push(`- ${v}`);
        for (const l of m.legal)
            out.push(`- ${fr ? "À vérifier" : "To check"} : ${l}`);
        out.push("");
    }
    out.push(`## ${fr ? "Pages à créer" : "Pages to create"}`, "", ...p.pagesToCreate.map((x) => `- [ ] ${x}`), "");
    out.push(`## ${fr ? "À faire vérifier par une personne" : "To be checked by a person"}`, "", ...p.humanChecks.map((x) => `- ${x}`), "");
    out.push(fr ? "_Profil fait avec NOXEL NEXUS. Vérification technique, pas un avis juridique._" : "_Profile made with NOXEL NEXUS. Technical check, not legal advice._");
    return out.join("\n");
}
/* ------------------------------------------------------------------ */
/* Simulateur de visiteur (idée 1)                                     */
/* ------------------------------------------------------------------ */
export const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "yi", "ps", "sd", "ug", "dv", "ckb"]);
/** Même décision que public/nexus/v1/lang.js (options par défaut + langue par défaut). */
export function langSuggestion(opts) {
    const pageLang = base(opts.pageLang);
    const alternates = {};
    for (const [k, v] of Object.entries(opts.alternates))
        if (k !== "x-default" && !alternates[base(k)])
            alternates[base(k)] = v;
    const offered = Object.keys(alternates);
    const def = base(opts.defaultLang);
    if (!pageLang || offered.length < 1 || (offered.length < 2 && !alternates[def]))
        return null;
    const detect = opts.detect ?? "auto";
    const first = base(opts.browserLangs[0]);
    const tz = opts.timeZone;
    const inQuebec = tz === "America/Montreal" || tz === "America/Blanc-Sablon" || (tz === "America/Toronto" && first === "fr");
    let wanted = null;
    if (detect !== "off") {
        for (const l of opts.browserLangs) {
            const b = base(l);
            if (b === pageLang)
                return null;
            if (alternates[b]) {
                wanted = b;
                break;
            }
        }
    }
    if (!wanted && def && alternates[def])
        wanted = def;
    if (!wanted && detect === "auto" && inQuebec && alternates.fr)
        wanted = "fr";
    if (!wanted || wanted === pageLang)
        return null;
    return wanted;
}
/** Fuseau typique de chaque marché, pour le simulateur. */
export const MARKET_TIMEZONES = {
    "CA-QC": "America/Toronto",
    "CA-EN": "America/Toronto",
    "CA-NB": "America/Moncton",
    FR: "Europe/Paris",
    BE: "Europe/Brussels",
    US: "America/New_York",
};
/**
 * Ce qu'un visiteur d'un marché verrait. pageLang et alternates viennent de la page d'accueil du
 * rapport du diagnostic (si on en a un) ; sans rapport, seule la partie formats est remplie.
 */
export function simulateVisitor(v, site, lang, now = new Date(), opts = {}) {
    const m = marketByCode(v.market);
    if (!m)
        return null;
    const t = MARKET_TARGETS[m.code];
    const browser = base(v.browserLang) || t?.required[0] || "en";
    const locale = `${browser}-${t ? t.country : "CA"}`;
    const timeZone = v.timeZone || MARKET_TIMEZONES[m.code] || "UTC";
    const fr = lang === "fr";
    const fmt = (o) => {
        try {
            return new Intl.DateTimeFormat(locale, { ...o, timeZone }).format(now);
        }
        catch {
            return new Intl.DateTimeFormat("en", o).format(now);
        }
    };
    let samplePrice = m.formats.price;
    try {
        samplePrice = new Intl.NumberFormat(locale, { style: "currency", currency: m.currency }).format(29.99);
    }
    catch {
        /* format du profil */
    }
    const warnings = [];
    let suggestion = null;
    let hasOwnLanguage = false;
    if (site) {
        const offered = new Set([base(site.pageLang), ...Object.keys(site.alternates).map(base)]);
        hasOwnLanguage = offered.has(browser);
        const mobileBlocked = v.device === "mobile" && opts.mobileOff;
        const wanted = mobileBlocked
            ? null
            : langSuggestion({ pageLang: site.pageLang, alternates: site.alternates, browserLangs: [v.browserLang, browser], timeZone, defaultLang: opts.defaultLang });
        if (wanted) {
            const url = Object.entries(site.alternates).find(([k]) => base(k) === wanted)?.[1] ?? "";
            suggestion = { lang: wanted, url };
        }
        if (!hasOwnLanguage)
            warnings.push(fr ? `Aucune version en ${langName(browser, "fr").toLowerCase()} : ce visiteur lit une autre langue.` : `No ${langName(browser, "en")} version: this visitor reads another language.`);
        if (base(site.pageLang) !== browser && hasOwnLanguage && !suggestion)
            warnings.push(fr ? "Une version dans sa langue existe, mais rien ne la lui propose (ajoutez lang.js ou un lien visible)." : "A version in their language exists, but nothing points them to it (add lang.js or a visible link).");
    }
    else {
        warnings.push(fr ? "Lancez d'abord le diagnostic international pour voir la langue proposée." : "Run the international check first to see the language suggested.");
    }
    if (v.device === "mobile")
        warnings.push(fr ? "Sur cellulaire, le sélecteur de langue doit rester visible sans ouvrir de menu caché." : "On phones, the language switcher should stay visible without a hidden menu.");
    return {
        locale,
        dir: RTL_LANGS.has(browser) ? "rtl" : "ltr",
        timeZone,
        localTime: fmt({ hour: "numeric", minute: "2-digit" }),
        sampleDate: fmt({ year: "numeric", month: "long", day: "numeric" }),
        samplePrice,
        currency: m.currency,
        phone: m.formats.phone,
        postalCode: m.formats.postalCode,
        suggestion,
        hasOwnLanguage,
        warnings,
    };
}
/** Page d'accueil du rapport : sa langue et ses versions (hreflang), pour le simulateur. */
export function homeFromReport(report) {
    const home = report?.pages[0];
    if (!home)
        return null;
    const alternates = {};
    for (const h of home.hreflang)
        if (!alternates[h.lang])
            alternates[h.lang] = h.href;
    const pageLang = home.contentLang === "fr" || home.contentLang === "en" ? home.contentLang : base(home.htmlLang);
    return pageLang ? { pageLang, alternates } : null;
}
/** Dernier rapport du diagnostic, gardé dans l'onglet en cours seulement (sessionStorage). */
export const LAST_REPORT_KEY = "noxel.nexus.lastReport";
