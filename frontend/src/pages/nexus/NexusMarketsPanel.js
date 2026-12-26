import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Marchés » (idée 9 du doc NEXUS).
 * Le client choisit ses marchés ; NEXUS donne la langue, le ton, le
 * vocabulaire, les formats et les règles à connaître, et exporte un profil
 * JSON pour le plan de 30 jours de NOXEL MARKETING. Choix gardé dans le
 * navigateur (noxel.nexus.markets).
 */
import { useEffect, useState } from "react";
import { MARKETS, MARKET_COMPLIANCE, exportMarketProfile } from "../../nexus-core/markets";
import { Card, GREEN, Pill, Row, isFrench, tr } from "./ui";
const RISK = { high: { color: "#ff6b6b", fr: "Risque élevé", en: "High risk" }, medium: { color: "#ffc83c", fr: "Risque moyen", en: "Medium risk" }, low: { color: "rgba(255,255,255,0.6)", fr: "Risque faible", en: "Low risk" } };
const STORAGE_KEY = "noxel.nexus.markets";
function loadMarkets() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed))
            return parsed.filter((c) => MARKETS.some((m) => m.code === c));
    }
    catch {
        /* rien de gardé */
    }
    return ["CA-QC"];
}
export default function NexusMarketsPanel() {
    const [selected, setSelected] = useState(loadMarkets);
    const [copied, setCopied] = useState(false);
    const lang = isFrench() ? "fr" : "en";
    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
        }
        catch {
            /* stockage indisponible */
        }
        setCopied(false);
    }, [selected]);
    const toggle = (code) => setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));
    async function copyProfile() {
        try {
            await navigator.clipboard.writeText(JSON.stringify(exportMarketProfile(selected, lang), null, 2));
            setCopied(true);
        }
        catch {
            setCopied(false);
        }
    }
    const chosen = MARKETS.filter((m) => selected.includes(m.code));
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Your markets", "Vos marchés"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Pick where you sell. NEXUS gives the language, tone, words and formats to use in each market. These are writing tips, not legal advice.", "Choisissez où vous vendez. NEXUS donne la langue, le ton, les mots et les formats à utiliser dans chaque marché. Ce sont des conseils de rédaction, pas un avis juridique.") }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: MARKETS.map((m) => (_jsx(Pill, { active: selected.includes(m.code), onClick: () => toggle(m.code), children: m.name[lang] }, m.code))) }), chosen.length > 0 && (_jsx("div", { style: { marginTop: 12 }, children: _jsx(Pill, { onClick: copyProfile, children: copied ? tr("Copied", "Copié") : tr("Copy the profile for NOXEL MARKETING", "Copier le profil pour NOXEL MARKETING") }) }))] }), _jsx("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }, children: chosen.map((m) => (_jsxs(Card, { title: m.name[lang], children: [_jsxs("div", { style: { display: "grid", gap: 6 }, children: [_jsx(Row, { label: tr("Languages", "Langues"), value: m.languages.map((l) => l.toUpperCase()).join(" · ") }), _jsx(Row, { label: tr("Locale", "Locale"), value: m.locale }), _jsx(Row, { label: tr("Date", "Date"), value: m.formats.date }), _jsx(Row, { label: tr("Time", "Heure"), value: m.formats.time }), _jsx(Row, { label: tr("Price", "Prix"), value: m.formats.price }), _jsx(Row, { label: tr("Phone", "Téléphone"), value: m.formats.phone }), _jsx(Row, { label: tr("Postal code", "Code postal"), value: m.formats.postalCode })] }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Tone", "Ton") }), _jsx("p", { style: { margin: 0, fontSize: 14, opacity: 0.85 }, children: m.tone[lang] }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Words to use", "Mots à utiliser") }), _jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }, children: m.vocabulary.map((v, i) => (_jsx("li", { children: v[lang] }, i))) }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Rules to know", "Règles à connaître") }), _jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }, children: m.legal.map((v, i) => (_jsx("li", { children: v[lang] }, i))) }), (MARKET_COMPLIANCE[m.code] ?? []).length > 0 && (_jsxs(_Fragment, { children: [_jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Compliance, with sources", "Conformité, avec sources") }), _jsx("div", { style: { display: "grid", gap: 8 }, children: MARKET_COMPLIANCE[m.code].map((c) => (_jsxs("div", { style: { padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", fontSize: 13 }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }, children: [_jsx("strong", { children: c.topic[lang] }), _jsx("span", { style: { fontSize: 11, fontWeight: 700, color: RISK[c.risk].color, textTransform: "uppercase" }, children: RISK[c.risk][lang] })] }), _jsxs("div", { style: { opacity: 0.85, marginTop: 4 }, children: [_jsx("b", { children: tr("Technical check: ", "Vérification technique : ") }), c.technical[lang]] }), _jsxs("div", { style: { opacity: 0.85, marginTop: 2 }, children: [_jsx("b", { children: tr("A person must check: ", "À faire vérifier par une personne : ") }), c.human[lang]] }), _jsxs("div", { style: { fontSize: 12, opacity: 0.65, marginTop: 4 }, children: [_jsx("a", { href: c.source.url, target: "_blank", rel: "noopener noreferrer", style: { color: GREEN }, children: c.source.name }), tr(" · source viewed on ", " · source consultée le "), c.checked] })] }, c.topic.en))) }), _jsx("p", { style: { margin: "8px 0 0", fontSize: 12, opacity: 0.6 }, children: tr("Technical check, not legal advice.", "Vérification technique, pas un conseil juridique.") })] }))] }, m.code))) })] }));
}
