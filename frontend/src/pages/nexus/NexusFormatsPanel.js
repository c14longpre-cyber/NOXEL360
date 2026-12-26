import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Formats » : le moteur de région branché.
 * Montre la région devinée (sans appel réseau), laisse l'usager la changer
 * et choisir 12 h / 24 h, métrique / impérial et le premier jour de la
 * semaine. Les formats s'appliquent ensuite aux dates de NOXEL360 (page
 * Compte) et sont gardés avec le compte quand l'usager est connecté.
 */
import { useMemo } from "react";
import { useRegion } from "../../region/RegionStore";
import { useRegionFormat } from "../../region/useRegionFormat";
import { detectSubdivision } from "../../region/subdivision";
import { Card, Pill, Row, inputStyle, tr } from "./ui";
const PROVINCE_NAMES = {
    "CA-QC": ["Quebec", "Québec"],
    "CA-ON": ["Ontario", "Ontario"],
    "CA-NB": ["New Brunswick", "Nouveau-Brunswick"],
    "CA-NS": ["Nova Scotia", "Nouvelle-Écosse"],
    "CA-NL": ["Newfoundland and Labrador", "Terre-Neuve-et-Labrador"],
    "CA-MB": ["Manitoba", "Manitoba"],
    "CA-SK": ["Saskatchewan", "Saskatchewan"],
    "CA-AB": ["Alberta", "Alberta"],
    "CA-BC": ["British Columbia", "Colombie-Britannique"],
    "CA-YT": ["Yukon", "Yukon"],
    "CA-NT": ["Northwest Territories", "Territoires du Nord-Ouest"],
    "CA-NU": ["Nunavut", "Nunavut"],
};
export default function NexusFormatsPanel() {
    const { region, regionInfo, regions, preferences, detection, setRegion, setPreferences, resetToAuto } = useRegion();
    const fmt = useRegionFormat();
    const now = useMemo(() => new Date(), []);
    const sortedRegions = useMemo(() => [...regions].sort((a, b) => a.name.localeCompare(b.name)), [regions]);
    const timeFormat = preferences.timeFormat ?? regionInfo.timeFormat ?? "24h";
    const measurement = preferences.measurementSystem ?? regionInfo.measurementSystem ?? "metric";
    const firstDay = preferences.firstDayOfWeek ?? regionInfo.firstDayOfWeek ?? 1;
    const province = detectSubdivision(region);
    const provinceName = province ? PROVINCE_NAMES[province] : null;
    const sourceLabel = {
        stored: tr("your choice", "votre choix"),
        timezone: tr("your time zone", "votre fuseau horaire"),
        navigator: tr("your browser language", "la langue de votre navigateur"),
        language: tr("your browser language", "la langue de votre navigateur"),
        fallback: tr("default value", "valeur par défaut"),
    };
    const dayNames = [tr("Sunday", "dimanche"), tr("Monday", "lundi"), tr("Saturday", "samedi")];
    const dayValue = (d) => (d === 0 ? 0 : d === 6 ? 2 : 1);
    return (_jsxs("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }, children: [_jsxs(Card, { title: tr("Your region", "Votre région"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14 }, children: tr("Guessed in your browser from your time zone and language. Nothing is sent to a server to guess it.", "Devinée dans votre navigateur à partir du fuseau horaire et de la langue. Rien n'est envoyé à un serveur pour la deviner.") }), _jsxs("label", { style: { display: "grid", gap: 6, fontSize: 13 }, children: [_jsx("span", { style: { opacity: 0.7 }, children: tr("Country or region", "Pays ou région") }), _jsx("select", { value: region, onChange: (e) => setRegion(e.target.value), style: { ...inputStyle, appearance: "auto" }, children: sortedRegions.map((r) => (_jsxs("option", { value: r.code, style: { color: "black" }, children: [r.flag, " ", r.name] }, r.code))) })] }), _jsxs("div", { style: { display: "grid", gap: 6, marginTop: 12 }, children: [detection && (_jsx(Row, { label: tr("Found with", "Trouvée avec"), value: sourceLabel[detection.source] || detection.source })), provinceName && (_jsx(Row, { label: tr("Province (estimate)", "Province (estimation)"), value: tr(provinceName[0], provinceName[1]) })), regionInfo.currencyCode && (_jsx(Row, { label: tr("Currency", "Devise"), value: `${regionInfo.currencyCode} ${regionInfo.currencySymbol ?? ""}` })), regionInfo.callingCode && _jsx(Row, { label: tr("Calling code", "Indicatif"), value: regionInfo.callingCode })] }), _jsx("div", { style: { marginTop: 12 }, children: _jsx(Pill, { onClick: resetToAuto, children: tr("Back to automatic", "Revenir en automatique") }) })] }), _jsx(Card, { title: tr("Your preferences", "Vos préférences"), children: _jsxs("div", { style: { display: "grid", gap: 14 }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontSize: 13, opacity: 0.7, marginBottom: 6 }, children: tr("Time", "Heure") }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx(Pill, { active: timeFormat === "24h", onClick: () => setPreferences({ timeFormat: "24h" }), children: "24 h" }), _jsx(Pill, { active: timeFormat === "12h", onClick: () => setPreferences({ timeFormat: "12h" }), children: "12 h" })] })] }), _jsxs("div", { children: [_jsx("div", { style: { fontSize: 13, opacity: 0.7, marginBottom: 6 }, children: tr("Units", "Unités") }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx(Pill, { active: measurement === "metric", onClick: () => setPreferences({ measurementSystem: "metric" }), children: tr("Metric (km, °C)", "Métrique (km, °C)") }), _jsx(Pill, { active: measurement === "imperial", onClick: () => setPreferences({ measurementSystem: "imperial" }), children: tr("Imperial (mi, °F)", "Impérial (mi, °F)") })] })] }), _jsxs("div", { children: [_jsx("div", { style: { fontSize: 13, opacity: 0.7, marginBottom: 6 }, children: tr("Week starts on", "La semaine commence le") }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [0, 1, 6].map((d) => (_jsx(Pill, { active: firstDay === d, onClick: () => setPreferences({ firstDayOfWeek: d }), children: dayNames[dayValue(d)] }, d))) })] }), _jsx("div", { children: _jsx(Pill, { onClick: () => setPreferences({ timeFormat: null, measurementSystem: null, firstDayOfWeek: null, timezone: null }), children: tr("Use the region's defaults", "Prendre les formats de la région") }) })] }) }), _jsxs(Card, { title: tr("Preview", "Aperçu"), children: [_jsxs("div", { style: { display: "grid", gap: 6 }, children: [_jsx(Row, { label: tr("Date", "Date"), value: fmt.formatDate(now) }), _jsx(Row, { label: tr("Date and time", "Date et heure"), value: fmt.formatDateTime(now) }), _jsx(Row, { label: tr("Amount", "Montant"), value: fmt.formatMoney(29) }), _jsx(Row, { label: tr("Number", "Nombre"), value: fmt.formatNumber(1234567.89) }), _jsx(Row, { label: tr("Distance", "Distance"), value: measurement === "imperial" ? `${fmt.formatNumber(6.2)} mi` : `${fmt.formatNumber(10)} km` })] }), _jsxs("p", { style: { margin: "12px 0 0", opacity: 0.6, fontSize: 12 }, children: [tr("Locale used:", "Locale utilisée :"), " ", fmt.locale] })] })] }));
}
