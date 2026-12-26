import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — matrice des marchés et résultat « NEXUS Ready » (idées 2 et 15 de la v3),
 * calculés à partir du rapport du diagnostic (international.ts). Montrée sous le résultat.
 */
import { Card, GREEN, isFrench, tr } from "./ui";
import { marketMatrix, readinessSentence } from "./international";
const READY = {
    ready: { color: GREEN, fr: "Prêt", en: "Ready" },
    partial: { color: "#ffc83c", fr: "Partiellement prêt", en: "Partly ready" },
    not_ready: { color: "#ff6b6b", fr: "Pas prêt", en: "Not ready" },
};
const AVAIL = { yes: { fr: "Oui", en: "Yes" }, partial: { fr: "Partielle", en: "Partial" }, no: { fr: "Non", en: "No" } };
const th = { textAlign: "start", padding: "4px 8px", fontWeight: 600 };
const td = { padding: "6px 8px", verticalAlign: "top" };
export default function MarketMatrix({ report }) {
    const lang = isFrench() ? "fr" : "en";
    const rows = marketMatrix(report, lang);
    return (_jsxs(Card, { title: tr("Where your site is ready to sell", "Où votre site est prêt à vendre"), children: [_jsx("p", { style: { margin: "0 0 12px", fontWeight: 600 }, children: readinessSentence(rows, lang) }), _jsx("div", { style: { overflowX: "auto" }, children: _jsxs("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 13 }, children: [_jsx("thead", { children: _jsxs("tr", { style: { opacity: 0.6 }, children: [_jsx("th", { style: th, children: tr("Market", "Marché") }), _jsx("th", { style: th, children: tr("Languages", "Langues") }), _jsx("th", { style: th, children: tr("Currency", "Devise") }), _jsx("th", { style: th, children: tr("Version available", "Version disponible") }), _jsx("th", { style: th, children: tr("Problems", "Problèmes") }), _jsx("th", { style: th, children: "NEXUS Ready" })] }) }), _jsx("tbody", { children: rows.map((r) => (_jsxs("tr", { style: { borderTop: "1px solid rgba(255,255,255,0.08)" }, children: [_jsx("td", { style: td, children: r.name }), _jsx("td", { style: td, children: r.languages.join(" / ") }), _jsx("td", { style: td, children: r.currency }), _jsxs("td", { style: td, children: [AVAIL[r.available][lang], r.missing.length > 0 && _jsx("div", { style: { fontSize: 11, opacity: 0.65 }, children: r.missing.join(" · ") })] }), _jsx("td", { style: td, children: r.problems }), _jsx("td", { style: { ...td, color: READY[r.ready].color, fontWeight: 700 }, children: READY[r.ready][lang] })] }, r.code))) })] }) }), _jsx("p", { style: { margin: "10px 0 0", fontSize: 12, opacity: 0.6 }, children: tr("A version counts when pages in the market's language exist and carry a matching hreflang or lang tag. Problems = critical and important ones on those pages or on the whole site.", "Une version compte quand des pages dans la langue du marché existent et portent une balise hreflang ou lang qui lui correspond. Problèmes = critiques et importants sur ces pages ou sur tout le site.") })] }));
}
