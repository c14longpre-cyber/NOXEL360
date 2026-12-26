import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — calendrier marketing par marché (idée 9 de la v3), sous « Fêtes et congés ».
 * 90 prochains jours : dates à éviter, campagnes avec les jours où publier, journées culturelles,
 * différences entre les régions choisies ; export CSV ou JSON. NOXEL MARKETING lit déjà ces
 * fêtes par le service NEXUS pour écrire ses plans de 30 jours.
 */
import { useMemo, useState } from "react";
import { HOLIDAY_REGIONS } from "../../nexus-core/holidays";
import { Card, GREEN, Pill, VIOLET, isFrench, tr } from "./ui";
import { calendarCsv, marketDifferences, marketingCalendar, roleName } from "./marketingCalendar";
const ROLE_COLOR = { avoid: "#ff6b6b", campaign: VIOLET, cultural: "rgba(255,255,255,0.65)" };
const KIND_SHORT = { statutory: { fr: "Férié", en: "Holiday" }, observance: { fr: "Soulignée", en: "Observed" }, commercial: { fr: "Commerciale", en: "Sales" } };
function download(name, text, type) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
export default function NexusMarketingCalendar({ region }) {
    const lang = isFrench() ? "fr" : "en";
    const [compare, setCompare] = useState([]);
    const from = new Date().toISOString().slice(0, 10);
    const to = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
    const items = useMemo(() => marketingCalendar(region, from, to), [region, from, to]);
    const regions = [region, ...compare.filter((c) => c !== region)];
    const diffs = useMemo(() => (regions.length > 1 ? marketDifferences(regions, from, to) : []), [regions.join(), from, to]);
    const name = (c) => HOLIDAY_REGIONS.find((r) => r.code === c)?.name[lang] ?? c;
    const fmt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", { month: "short", day: "numeric" });
    return (_jsxs(Card, { title: tr("Marketing calendar, next 90 days", "Calendrier marketing, 90 prochains jours"), children: [_jsxs("ul", { style: { listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }, children: [items.map((i) => (_jsxs("li", { style: { padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)" }, children: [_jsxs("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "baseline" }, children: [_jsx("strong", { children: fmt(i.date) }), _jsx("span", { children: i.name[lang] }), _jsx("span", { style: { fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: ROLE_COLOR[i.role] }, children: roleName(i.role, lang) })] }), _jsx("div", { style: { fontSize: 13, opacity: 0.85, marginTop: 4 }, children: i.idea[lang] }), _jsxs("div", { style: { fontSize: 12, opacity: 0.6, marginTop: 2 }, children: [tr("Publish on: ", "Publier le : "), i.publishOn.map(fmt).join(" · ")] })] }, i.date + i.name.en))), !items.length && _jsx("li", { children: tr("No key date in the next 90 days.", "Aucune date clé dans les 90 prochains jours.") })] }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }, children: [_jsx(Pill, { onClick: () => download(`nexus-calendrier-${region.toLowerCase()}.csv`, calendarCsv(items, lang), "text/csv;charset=utf-8"), children: "CSV" }), _jsx(Pill, { onClick: () => download(`nexus-calendrier-${region.toLowerCase()}.json`, JSON.stringify({ source: "NOXEL NEXUS", region, from, to, items }, null, 2), "application/json"), children: "JSON" })] }), _jsx("h3", { style: { fontSize: 14, margin: "18px 0 8px" }, children: tr("Compare with other markets", "Comparer avec d'autres marchés") }), _jsx("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" }, children: HOLIDAY_REGIONS.filter((r) => r.code !== region).map((r) => (_jsx(Pill, { active: compare.includes(r.code), onClick: () => setCompare((s) => (s.includes(r.code) ? s.filter((x) => x !== r.code) : [...s, r.code])), children: r.name[lang] }, r.code))) }), regions.length > 1 && (_jsx("div", { style: { overflowX: "auto", marginTop: 10 }, children: diffs.length ? (_jsxs("table", { style: { borderCollapse: "collapse", fontSize: 13, width: "100%" }, children: [_jsx("thead", { children: _jsxs("tr", { style: { opacity: 0.6 }, children: [_jsx("th", { style: { textAlign: "start", padding: "4px 8px" }, children: tr("Date", "Date") }), _jsx("th", { style: { textAlign: "start", padding: "4px 8px" }, children: tr("Day", "Jour") }), regions.map((r) => (_jsx("th", { style: { textAlign: "start", padding: "4px 8px" }, children: name(r) }, r)))] }) }), _jsx("tbody", { children: diffs.map((d) => (_jsxs("tr", { style: { borderTop: "1px solid rgba(255,255,255,0.08)" }, children: [_jsx("td", { style: { padding: "6px 8px" }, children: fmt(d.date) }), _jsx("td", { style: { padding: "6px 8px" }, children: d.name[lang] }), regions.map((r) => (_jsx("td", { style: { padding: "6px 8px", color: d.byRegion[r] === "statutory" ? GREEN : undefined, opacity: d.byRegion[r] ? 1 : 0.4 }, children: d.byRegion[r] ? KIND_SHORT[d.byRegion[r]][lang] : "—" }, r)))] }, d.date + d.name.en))) })] })) : (_jsx("p", { style: { margin: 0, fontSize: 13 }, children: tr("Same key dates in these markets over the next 90 days.", "Mêmes dates clés dans ces marchés pour les 90 prochains jours.") })) }))] }));
}
