import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Fêtes et congés » (idée 10 du doc NEXUS).
 * Jours fériés, journées soulignées et dates commerciales d'une région pour
 * une année, avec export .ics pour l'agenda. Calcul local (nexus-core/holidays.ts).
 */
import { useMemo, useState } from "react";
import { HOLIDAY_NOTICE, HOLIDAY_REGIONS, HOLIDAY_SOURCES, holidaysFor, holidaysToIcs } from "../../nexus-core/holidays";
import NexusMarketingCalendar from "./NexusMarketingCalendar";
import { detectSubdivision } from "../../region/subdivision";
import { useRegion } from "../../region/RegionStore";
import { useRegionFormat } from "../../region/useRegionFormat";
import { Card, GREEN, Pill, VIOLET, inputStyle, isFrench, tr } from "./ui";
const KIND_STYLE = {
    statutory: { color: GREEN, en: "Public holiday", fr: "Férié" },
    observance: { color: "rgba(255,255,255,0.65)", en: "Observed", fr: "Soulignée" },
    commercial: { color: VIOLET, en: "Sales date", fr: "Date commerciale" },
};
function defaultRegion(country) {
    const sub = detectSubdivision(country);
    if (sub && HOLIDAY_REGIONS.some((r) => r.code === sub))
        return sub;
    if (HOLIDAY_REGIONS.some((r) => r.code === country))
        return country;
    return "CA-QC";
}
export default function NexusHolidaysPanel() {
    const { region } = useRegion();
    const fmt = useRegionFormat();
    const thisYear = new Date().getFullYear();
    const [code, setCode] = useState(() => defaultRegion(region));
    const [year, setYear] = useState(thisYear);
    const [show, setShow] = useState({ statutory: true, observance: true, commercial: true });
    const lang = isFrench() ? "fr" : "en";
    const list = useMemo(() => holidaysFor(code, year).filter((h) => show[h.kind]), [code, year, show]);
    const today = new Date().toISOString().slice(0, 10);
    function downloadIcs() {
        const blob = new Blob([holidaysToIcs(code, year, lang)], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `nexus-${code.toLowerCase()}-${year}.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Holidays and key dates", "Fêtes, congés et dates clés"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Plan promotions, posts and opening hours around each region's holidays. Check your own obligations with your province's labour standards office.", "Planifiez promotions, publications et heures d'ouverture selon les congés de chaque région. Vérifiez vos obligations auprès de la CNESST ou du ministère du Travail de votre province.") }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [_jsx("select", { value: code, onChange: (e) => setCode(e.target.value), style: { ...inputStyle, appearance: "auto" }, "aria-label": tr("Region", "Région"), children: HOLIDAY_REGIONS.map((r) => (_jsx("option", { value: r.code, style: { color: "black" }, children: r.name[lang] }, r.code))) }), _jsx("select", { value: year, onChange: (e) => setYear(Number(e.target.value)), style: { ...inputStyle, appearance: "auto" }, "aria-label": tr("Year", "Année"), children: [thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map((y) => (_jsx("option", { value: y, style: { color: "black" }, children: y }, y))) }), Object.keys(KIND_STYLE).map((k) => (_jsx(Pill, { active: show[k], onClick: () => setShow((s) => ({ ...s, [k]: !s[k] })), children: KIND_STYLE[k][lang] }, k))), _jsx(Pill, { onClick: downloadIcs, children: tr("Download for my calendar (.ics)", "Télécharger pour mon agenda (.ics)") })] }), _jsx("p", { style: { margin: "12px 0 0", fontSize: 12, opacity: 0.7, maxWidth: 780 }, children: HOLIDAY_NOTICE[lang] }), HOLIDAY_SOURCES[code] && (_jsxs("p", { style: { margin: "6px 0 0", fontSize: 12, opacity: 0.7 }, children: [tr("Official source: ", "Source officielle : "), _jsx("a", { href: HOLIDAY_SOURCES[code].url, target: "_blank", rel: "noopener noreferrer", style: { color: GREEN }, children: HOLIDAY_SOURCES[code].name[lang] }), tr(" · checked on ", " · vérifiée le "), HOLIDAY_SOURCES[code].verified] }))] }), _jsx(Card, { children: _jsx("ul", { style: { listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }, children: list.map((h) => {
                        const past = h.date < today;
                        return (_jsxs("li", { style: {
                                display: "grid",
                                gridTemplateColumns: "minmax(140px, 180px) 1fr auto",
                                gap: 12,
                                alignItems: "center",
                                padding: "8px 10px",
                                borderRadius: 8,
                                background: "rgba(255,255,255,0.04)",
                                border: "1px solid rgba(255,255,255,0.08)",
                                opacity: past ? 0.55 : 1,
                                fontSize: 14,
                            }, children: [_jsx("span", { style: { fontWeight: 600 }, children: fmt.formatDate(`${h.date}T12:00:00`) }), _jsxs("span", { children: [h.name[lang], h.note && _jsx("span", { style: { display: "block", fontSize: 12, opacity: 0.65 }, children: h.note[lang] })] }), _jsx("span", { style: { fontSize: 11, fontWeight: 700, color: KIND_STYLE[h.kind].color, textTransform: "uppercase" }, children: KIND_STYLE[h.kind][lang] })] }, h.date + h.name.en));
                    }) }) }), _jsx(NexusMarketingCalendar, { region: code })] }));
}
