import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « NEXUS Readiness Score » (v3) : contrôle technique complet d'un site.
 * Lit chaque dimension chez l'outil NOXEL qui la fait déjà (NOXEL SEO pour la conformité,
 * le SEO et l'IA, et l'expérience ; NEXUS pour la publicité et la confiance), puis calcule
 * un score global et un plan d'action. Le navigateur appelle les outils publics et gratuits :
 * rien n'est gardé par NEXUS. Réputation : première version (ce que le site dit de l'entreprise).
 */
import { useState } from "react";
import { Card, GREEN, Pill, inputStyle, isFrench, tr } from "./ui";
import { DIMENSIONS, READINESS_MARKETS, actionPlan, adsFrom, domainOf, legalFrom, readinessScore, reputationDimFrom, seoAiFrom, trustDimFrom, uxFrom, } from "./readiness";
const NEXUS_API = import.meta.env.VITE_API_URL || "https://api.noxel360.com";
const SEO_API = "https://api.noxelseo.com";
const color = (n) => (n === null ? "rgba(255,255,255,0.4)" : n >= 80 ? GREEN : n >= 55 ? "#ffc83c" : "#ff6b6b");
async function getJson(url, init) {
    const res = await fetch(url, { credentials: "omit", ...init, headers: { Accept: "application/json", ...(init?.headers ?? {}) } });
    return { ok: res.ok, status: res.status, json: await res.json().catch(() => null) };
}
export default function NexusReadinessPanel() {
    const lang = isFrench() ? "fr" : "en";
    const [url, setUrl] = useState("");
    const [market, setMarket] = useState("qc");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [dims, setDims] = useState(null);
    const [notYet, setNotYet] = useState([]);
    async function run(e) {
        e?.preventDefault();
        const domain = domainOf(url);
        if (!domain || busy) {
            if (!domain)
                setError(tr("Enter a website address.", "Entrez l'adresse d'un site."));
            return;
        }
        const m = READINESS_MARKETS.find((x) => x.code === market) ?? READINESS_MARKETS[0];
        const site = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
        setBusy(true);
        setError(null);
        setDims(null);
        const fail = (code, why) => ({ code, score: null, status: "error", actions: [], error: why });
        const reason = (r) => r.status === 429 ? tr("Daily limit reached, try again later.", "Limite atteinte, réessayez plus tard.") : r.json?.error || tr("The check did not answer.", "La vérification n'a pas répondu.");
        const trustP = getJson(`${NEXUS_API}/api/nexus/trust-check`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: site, adRegions: m.ads }),
        }).catch(() => null);
        const legalP = getJson(`${SEO_API}/api/conformite/scan?url=${encodeURIComponent(site)}&region=${m.legal}&lang=${lang}`).catch(() => null);
        const aeoP = getJson(`${SEO_API}/api/aeo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
        const geoP = getJson(`${SEO_API}/api/geo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
        const repP = getJson(`${NEXUS_API}/api/nexus/reputation-check`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: site }),
        }).catch(() => null);
        const sxoP = getJson(`${SEO_API}/api/sxo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
        const [trust, legal, aeo, geo, sxo, rep] = await Promise.all([trustP, legalP, aeoP, geoP, sxoP, repP]);
        const none = tr("The check did not answer.", "La vérification n'a pas répondu.");
        const out = [
            legal?.ok && legal.json?.success ? legalFrom(legal.json.data) : fail("legal", legal ? reason(legal) : none),
            trust?.ok && trust.json?.ok ? adsFrom(trust.json.report.adFindings, lang) : fail("ads", trust ? reason(trust) : none),
            trust?.ok && trust.json?.ok ? trustDimFrom(trust.json.report, lang) : fail("trust", trust ? reason(trust) : none),
            aeo?.ok || geo?.ok ? seoAiFrom(aeo?.json?.aeo, geo?.json?.geo) : fail("seo_ai", aeo ? reason(aeo) : none),
            sxo?.ok ? uxFrom(sxo.json?.sxo) : fail("ux", sxo ? reason(sxo) : none),
            rep?.ok && rep.json?.ok ? reputationDimFrom(rep.json.report, lang) : fail("reputation", rep ? reason(rep) : none),
        ];
        setDims(out);
        setNotYet(rep?.ok && Array.isArray(rep.json?.report?.notYet) ? rep.json.report.notYet : []);
        if (out.every((d) => d.status !== "done"))
            setError(tr("No check could read this site.", "Aucune vérification n'a pu lire ce site."));
        setBusy(false);
    }
    const total = dims ? readinessScore(dims) : null;
    const plan = dims ? actionPlan(dims) : [];
    const label = (code) => DIMENSIONS.find((d) => d.code === code).label[lang];
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: "NEXUS Readiness Score", children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("A full technical check of a site before it grows: legal compliance, advertising, trust, SEO and AI visibility, user experience and reputation. Each part comes from the NOXEL tool that already does it.", "Le contrôle technique complet d'un site avant sa croissance : conformité légale, publicité, confiance, visibilité SEO et IA, expérience et réputation. Chaque partie vient de l'outil NOXEL qui le fait déjà.") }), _jsxs("form", { onSubmit: run, style: { display: "grid", gap: 10 }, children: [_jsx("input", { value: url, onChange: (e) => setUrl(e.target.value), placeholder: "https://www.exemple.ca", "aria-label": tr("Website address", "Adresse du site"), style: inputStyle }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, role: "radiogroup", "aria-label": tr("Main market", "Marché principal"), children: READINESS_MARKETS.map((x) => (_jsx(Pill, { active: market === x.code, onClick: () => setMarket(x.code), children: x.label[lang] }, x.code))) }), _jsx("div", { children: _jsx("button", { type: "submit", disabled: busy || !url.trim(), style: { padding: "10px 18px", borderRadius: 10, border: "none", background: GREEN, color: "#0b0b0f", fontWeight: 700, cursor: busy ? "wait" : "pointer", opacity: busy || !url.trim() ? 0.6 : 1 }, children: busy ? tr("Checking the site (up to a minute)…", "Vérification du site (jusqu'à une minute)…") : tr("Run the full check", "Lancer le contrôle complet") }) })] }), error && _jsx("p", { style: { color: "#ff6b6b", margin: "10px 0 0" }, children: error })] }), dims && (_jsxs(_Fragment, { children: [_jsxs(Card, { title: tr("Overall score", "Score global"), children: [_jsxs("div", { style: { display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }, children: [_jsx("span", { style: { fontSize: 48, fontWeight: 800, color: color(total) }, children: total ?? "–" }), _jsx("span", { style: { opacity: 0.7 }, children: "/ 100" }), _jsx("span", { style: { opacity: 0.7, fontSize: 13 }, children: tr(`Average of the ${dims.filter((d) => d.status === "done").length} parts measured.`, `Moyenne des ${dims.filter((d) => d.status === "done").length} parties mesurées.`) })] }), _jsx("div", { style: { display: "grid", gap: 10, marginTop: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }, children: dims.map((d) => {
                                    const meta = DIMENSIONS.find((x) => x.code === d.code);
                                    return (_jsxs("div", { style: { padding: 10, borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)" }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", gap: 8 }, children: [_jsx("strong", { style: { fontSize: 14 }, children: meta.label[lang] }), _jsx("span", { style: { fontWeight: 800, color: color(d.score) }, children: d.status === "done" ? d.score : d.status === "soon" ? tr("Soon", "À venir") : "–" })] }), _jsx("div", { style: { height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", marginTop: 6 }, "aria-hidden": true, children: _jsx("div", { style: { width: `${d.score ?? 0}%`, height: "100%", borderRadius: 3, background: color(d.score) } }) }), _jsx("div", { style: { fontSize: 12, opacity: 0.6, marginTop: 6 }, children: d.status === "error" ? d.error : meta.source[lang] })] }, d.code));
                                }) })] }), _jsxs(Card, { title: tr("Action plan", "Plan d'action"), children: [plan.length === 0 ? (_jsx("p", { style: { margin: 0, color: GREEN }, children: tr("Nothing urgent found in the parts measured.", "Rien d'urgent trouvé dans les parties mesurées.") })) : (_jsx("ol", { style: { margin: 0, paddingInlineStart: 22, display: "grid", gap: 8, fontSize: 14 }, children: plan.map((a, i) => (_jsxs("li", { children: [_jsx("span", { style: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: a.priority === 1 ? "#ff6b6b" : a.priority === 2 ? "#ffc83c" : "rgba(255,255,255,0.6)" }, children: label(a.dim) }), _jsx("div", { style: { opacity: 0.9 }, children: a.text })] }, i))) })), notYet.length > 0 && (_jsxs("p", { style: { margin: "12px 0 0", fontSize: 13, opacity: 0.7 }, children: [tr("Reputation, not checked yet: ", "Réputation, pas encore vérifié : "), notYet.map((n) => n[lang].toLowerCase()).join(", "), "."] })), _jsx("p", { style: { margin: "12px 0 0", fontSize: 12, opacity: 0.6 }, children: tr("Technical check, not legal advice. Details for each part are in NOXEL SEO and in the Advertising standards and Trust tabs.", "Vérification technique, pas un avis juridique. Le détail de chaque partie est dans NOXEL SEO et dans les onglets Normes publicitaires et Confiance.") })] })] }))] }));
}
