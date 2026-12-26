import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Normes commerciales et confiance » (v3).
 * Envoie l'adresse (et, au choix, le texte d'une publicité) à /api/nexus/trust-check,
 * qui lit l'accueil et au plus 5 pages utiles et fait 15 vérifications. Rien n'est gardé.
 */
import { useState } from "react";
import { Card, GREEN, inputStyle, isFrench, tr } from "./ui";
const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";
const STATUS = {
    ok: { color: GREEN, icon: "✓", en: "OK", fr: "Correct" },
    warn: { color: "#ffc83c", icon: "!", en: "To improve", fr: "À améliorer" },
    fail: { color: "#ff6b6b", icon: "✕", en: "Missing or risky", fr: "Absent ou risqué" },
    na: { color: "rgba(255,255,255,0.5)", icon: "–", en: "Not checked", fr: "Non vérifié" },
};
const ORDER = { fail: 0, warn: 1, ok: 2, na: 3 };
export default function NexusTrustPanel() {
    const lang = isFrench() ? "fr" : "en";
    const [url, setUrl] = useState("");
    const [adText, setAdText] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [report, setReport] = useState(null);
    async function run(e) {
        e?.preventDefault();
        if (!url.trim() || busy)
            return;
        setBusy(true);
        setError(null);
        setReport(null);
        try {
            const res = await fetch(`${API_BASE}/api/nexus/trust-check`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ url: url.trim(), adText: adText.trim() || undefined }),
            });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.ok) {
                if (res.status === 429)
                    setError(tr("Too many checks. Try again in a few minutes.", "Trop d'analyses. Réessayez dans quelques minutes."));
                else if (json?.error === "The site could not be reached")
                    setError(tr("The site could not be reached. Check the address.", "Le site n'a pas répondu. Vérifiez l'adresse."));
                else
                    setError(tr("This address cannot be checked.", "Cette adresse ne peut pas être analysée."));
                return;
            }
            setReport(json.report);
        }
        catch {
            setError(tr("The check could not run. Try again later.", "L'analyse n'a pas pu se faire. Réessayez plus tard."));
        }
        finally {
            setBusy(false);
        }
    }
    const sorted = report ? [...report.checks].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.weight - a.weight) : [];
    const scoreColor = !report ? GREEN : report.score >= 80 ? GREEN : report.score >= 55 ? "#ffc83c" : "#ff6b6b";
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Business standards and trust", "Normes commerciales et confiance"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Is the site clear, credible and reassuring? NEXUS reads the home page and up to 5 useful pages (contact, about, returns, terms, delivery) and runs 15 checks. Nothing is kept.", "Le site est-il clair, crédible et rassurant ? NEXUS lit l'accueil et au plus 5 pages utiles (contact, à propos, retours, conditions, livraison) et fait 15 vérifications. Rien n'est gardé.") }), _jsxs("form", { onSubmit: run, style: { display: "grid", gap: 10 }, children: [_jsx("input", { value: url, onChange: (e) => setUrl(e.target.value), placeholder: "https://www.exemple.ca", "aria-label": tr("Website address", "Adresse du site"), style: inputStyle }), _jsx("textarea", { value: adText, onChange: (e) => setAdText(e.target.value.slice(0, 1000)), rows: 3, placeholder: tr("Optional: text of the ad that leads to this page", "Facultatif : texte de la publicité qui mène à cette page"), "aria-label": tr("Ad text", "Texte de la publicité"), style: { ...inputStyle, resize: "vertical", fontFamily: "inherit" } }), _jsx("div", { children: _jsx("button", { type: "submit", disabled: busy || !url.trim(), style: { padding: "10px 18px", borderRadius: 10, border: "none", background: GREEN, color: "#0b0b0f", fontWeight: 700, cursor: busy ? "wait" : "pointer", opacity: busy || !url.trim() ? 0.6 : 1 }, children: busy ? tr("Reading the site…", "Lecture du site…") : tr("Check trust", "Vérifier la confiance") }) })] }), error && _jsx("p", { style: { color: "#ff6b6b", margin: "10px 0 0" }, children: error })] }), report && (_jsxs(_Fragment, { children: [_jsxs(Card, { title: tr("Trust score", "Score de confiance"), children: [_jsxs("div", { style: { display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }, children: [_jsx("span", { style: { fontSize: 44, fontWeight: 800, color: scoreColor }, children: report.score }), _jsx("span", { style: { opacity: 0.7 }, children: "/ 100" }), _jsxs("span", { style: { opacity: 0.7, fontSize: 13 }, children: [report.isShop ? tr("Read as an online shop.", "Lu comme une boutique en ligne.") : tr("Read as a service or showcase site.", "Lu comme un site de services ou une vitrine."), " ", tr(`${report.pagesRead.length} page(s) read.`, `${report.pagesRead.length} page(s) lue(s).`)] })] }), _jsx("p", { style: { margin: "8px 0 0", fontSize: 12, opacity: 0.6 }, children: report.disclaimer[lang] })] }), _jsx(Card, { title: tr("The 15 checks", "Les 15 vérifications"), children: _jsx("div", { style: { display: "grid", gap: 8 }, children: sorted.map((c) => {
                                const s = STATUS[c.status];
                                return (_jsxs("div", { style: { padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", fontSize: 14 }, children: [_jsxs("div", { style: { display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }, children: [_jsx("span", { style: { color: s.color, fontWeight: 800, width: 14 }, "aria-hidden": true, children: s.icon }), _jsx("strong", { children: c.label[lang] }), _jsx("span", { style: { fontSize: 11, color: s.color, textTransform: "uppercase", fontWeight: 700 }, children: s[lang] })] }), _jsx("div", { style: { opacity: 0.85, marginTop: 4, paddingInlineStart: 22 }, children: c.detail[lang] }), c.evidence.length > 0 && (_jsxs("div", { style: { fontSize: 12, opacity: 0.6, marginTop: 4, paddingInlineStart: 22 }, children: [tr("Found: ", "Trouvé : "), c.evidence.map((e) => `« ${e} »`).join(", ")] }))] }, c.code));
                            }) }) }), _jsx(Card, { title: tr("Pages read", "Pages lues"), children: _jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 13, opacity: 0.8 }, children: report.pagesRead.map((p) => (_jsx("li", { children: p }, p))) }) })] }))] }));
}
