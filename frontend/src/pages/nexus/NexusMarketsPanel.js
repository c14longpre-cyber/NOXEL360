import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Marchés » (idée 9 du doc NEXUS).
 * Le client choisit ses marchés ; NEXUS donne la langue, le ton, le
 * vocabulaire, les formats et les règles à connaître, et exporte un profil
 * JSON pour le plan de 30 jours de NOXEL MARKETING. Choix gardé dans le
 * navigateur (noxel.nexus.markets).
 */
import { useEffect, useState } from "react";
import { MARKETS, exportMarketProfile } from "../../nexus-core/markets";
import { Card, Pill, Row, isFrench, tr } from "./ui";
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
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Your markets", "Vos marchés"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Pick where you sell. NEXUS gives the language, tone, words and formats to use in each market. These are writing tips, not legal advice.", "Choisissez où vous vendez. NEXUS donne la langue, le ton, les mots et les formats à utiliser dans chaque marché. Ce sont des conseils de rédaction, pas un avis juridique.") }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: MARKETS.map((m) => (_jsx(Pill, { active: selected.includes(m.code), onClick: () => toggle(m.code), children: m.name[lang] }, m.code))) }), chosen.length > 0 && (_jsx("div", { style: { marginTop: 12 }, children: _jsx(Pill, { onClick: copyProfile, children: copied ? tr("Copied", "Copié") : tr("Copy the profile for NOXEL MARKETING", "Copier le profil pour NOXEL MARKETING") }) }))] }), _jsx("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }, children: chosen.map((m) => (_jsxs(Card, { title: m.name[lang], children: [_jsxs("div", { style: { display: "grid", gap: 6 }, children: [_jsx(Row, { label: tr("Languages", "Langues"), value: m.languages.map((l) => l.toUpperCase()).join(" · ") }), _jsx(Row, { label: tr("Locale", "Locale"), value: m.locale }), _jsx(Row, { label: tr("Date", "Date"), value: m.formats.date }), _jsx(Row, { label: tr("Time", "Heure"), value: m.formats.time }), _jsx(Row, { label: tr("Price", "Prix"), value: m.formats.price }), _jsx(Row, { label: tr("Phone", "Téléphone"), value: m.formats.phone }), _jsx(Row, { label: tr("Postal code", "Code postal"), value: m.formats.postalCode })] }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Tone", "Ton") }), _jsx("p", { style: { margin: 0, fontSize: 14, opacity: 0.85 }, children: m.tone[lang] }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Words to use", "Mots à utiliser") }), _jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }, children: m.vocabulary.map((v, i) => (_jsx("li", { children: v[lang] }, i))) }), _jsx("h3", { style: { fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }, children: tr("Rules to know", "Règles à connaître") }), _jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }, children: m.legal.map((v, i) => (_jsx("li", { children: v[lang] }, i))) })] }, m.code))) })] }));
}
