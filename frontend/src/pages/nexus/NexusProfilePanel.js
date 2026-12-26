import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Profil international » (idées 4 et 5 de la v3).
 * L'utilisateur choisit ses marchés et la forme des adresses ; NEXUS génère les versions du site,
 * les balises hreflang (HTML, sitemap, en-tête HTTP), les formats, le ton, les mots à privilégier,
 * les points à vérifier et les pages à créer, en un document à remettre à un développeur ou
 * un rédacteur (Markdown à copier ou télécharger). Tout se calcule dans le navigateur.
 */
import { useState } from "react";
import { MARKETS } from "../../nexus-core/markets";
import { Card, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import { internationalProfile, profileToMarkdown } from "./international";
function Code({ children }) {
    return (_jsx("pre", { style: { margin: "8px 0 0", padding: 12, borderRadius: 10, background: "rgba(0,0,0,0.45)", border: "1px solid rgba(255,255,255,0.1)", overflowX: "auto", fontSize: 12, whiteSpace: "pre" }, children: _jsx("code", { children: children }) }));
}
export default function NexusProfilePanel() {
    const lang = isFrench() ? "fr" : "en";
    const [site, setSite] = useState("");
    const [codes, setCodes] = useState(["CA-QC", "CA-EN"]);
    const [structure, setStructure] = useState("folders");
    const [format, setFormat] = useState("html");
    const [notice, setNotice] = useState(null);
    const toggle = (c) => setCodes((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]));
    const profile = internationalProfile(site || "exemple.ca", codes, structure, lang);
    const md = profile ? profileToMarkdown(profile, lang) : "";
    async function copy(text, done) {
        try {
            await navigator.clipboard.writeText(text);
            setNotice(done);
        }
        catch {
            setNotice(tr("Copy failed. Your browser blocked it.", "La copie n'a pas marché : votre navigateur l'a bloquée."));
        }
    }
    function download() {
        const blob = new Blob([md], { type: "text/markdown" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `nexus-profil-${(profile?.site ?? "site").replace(/^https:\/\//, "")}.md`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("International profile generator", "Générateur de profil international"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 780 }, children: tr("Pick your markets. NEXUS lists the site versions, the hreflang tags, formats, tone, words to use, rules to check and pages to create, in one document for your developer or writer.", "Choisissez vos marchés. NEXUS donne les versions du site, les balises hreflang, les formats, le ton, les mots à privilégier, les règles à vérifier et les pages à créer, en un document pour votre développeur ou votre rédacteur.") }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [_jsx("input", { type: "text", inputMode: "url", value: site, onChange: (e) => setSite(e.target.value), placeholder: tr("example.com", "exemple.ca"), "aria-label": tr("Website address", "Adresse du site"), style: { ...inputStyle, flex: "1 1 240px" } }), _jsx(Pill, { active: structure === "folders", onClick: () => setStructure("folders"), children: tr("Folders (/fr-ca/)", "Dossiers (/fr-ca/)") }), _jsx(Pill, { active: structure === "subdomains", onClick: () => setStructure("subdomains"), children: tr("Subdomains (fr-ca.)", "Sous-domaines (fr-ca.)") })] }), _jsx("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }, children: MARKETS.map((m) => (_jsx(Pill, { active: codes.includes(m.code), onClick: () => toggle(m.code), children: m.name[lang] }, m.code))) })] }), !profile && _jsx("p", { style: { margin: 0 }, children: tr("Pick at least one market and a valid address.", "Choisissez au moins un marché et une adresse valide.") }), profile && (_jsxs(_Fragment, { children: [_jsxs(Card, { title: tr("Site versions", "Versions du site"), children: [_jsxs("div", { style: { display: "grid", gap: 6 }, children: [profile.versions.map((v) => (_jsx(Row, { label: _jsxs("span", { children: [v.locale, " \u00B7 lang=\"", v.locale, "\""] }), value: _jsx("span", { style: { wordBreak: "break-all" }, children: v.url }) }, v.locale))), _jsx(Row, { label: "x-default", value: profile.xDefault })] }), _jsxs("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }, children: [_jsx(Pill, { active: format === "html", onClick: () => setFormat("html"), children: "HTML" }), _jsx(Pill, { active: format === "sitemap", onClick: () => setFormat("sitemap"), children: tr("XML sitemap", "Sitemap XML") }), _jsx(Pill, { active: format === "header", onClick: () => setFormat("header"), children: tr("HTTP header", "En-tête HTTP") })] }), _jsx(Code, { children: profile.tags[format] }), _jsx("div", { style: { marginTop: 8 }, children: _jsx(Pill, { onClick: () => void copy(profile.tags[format], tr("Tags copied.", "Balises copiées.")), children: tr("Copy the tags", "Copier les balises") }) })] }), _jsx("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }, children: profile.markets.map((m) => (_jsxs(Card, { title: m.name, children: [_jsxs("div", { style: { display: "grid", gap: 6 }, children: [_jsx(Row, { label: tr("Languages", "Langues"), value: m.languages.join(", ") }), _jsx(Row, { label: tr("Currency", "Devise"), value: m.currency }), _jsx(Row, { label: tr("Price", "Prix"), value: m.formats.price }), _jsx(Row, { label: tr("Date", "Date"), value: m.formats.date }), _jsx(Row, { label: tr("Phone", "Téléphone"), value: m.formats.phone })] }), _jsx("p", { style: { fontSize: 13, opacity: 0.85, margin: "10px 0 4px" }, children: m.tone }), _jsxs("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 13, opacity: 0.85 }, children: [m.vocabulary.map((v) => (_jsx("li", { children: v }, v))), m.legal.map((l) => (_jsxs("li", { style: { color: "#ffc83c" }, children: [tr("To check: ", "À vérifier : "), l] }, l)))] })] }, m.code))) }), _jsxs(Card, { title: tr("Pages to create and checks by a person", "Pages à créer et vérifications par une personne"), children: [_jsx("ul", { style: { margin: 0, paddingInlineStart: 18, fontSize: 14, display: "grid", gap: 4 }, children: profile.pagesToCreate.map((p) => (_jsx("li", { children: p }, p))) }), _jsx("ul", { style: { margin: "10px 0 0", paddingInlineStart: 18, fontSize: 13, opacity: 0.8, display: "grid", gap: 4 }, children: profile.humanChecks.map((p) => (_jsx("li", { children: p }, p))) }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }, children: [_jsx(Pill, { onClick: () => void copy(md, tr("Profile copied.", "Profil copié.")), children: tr("Copy the whole profile", "Copier tout le profil") }), _jsx(Pill, { onClick: download, children: tr("Download (.md)", "Télécharger (.md)") })] }), notice && _jsx("p", { style: { margin: "8px 0 0", fontSize: 13 }, children: notice })] })] }))] }));
}
