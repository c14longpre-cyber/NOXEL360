import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Projets clients » (idées 11 et 12 de la v3) : un projet
 * par site client, gardé sur le serveur avec le compte. Chaque analyse garde un
 * résumé (score, problèmes, visibilité IA) pour l'avant/après.
 */
import { useEffect, useState } from "react";
import { useAuthStore } from "../../auth/AuthStore";
import { MARKETS } from "../../nexus-core/markets";
import { Card, GREEN, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import { AI_CHECK_LABEL, PRO_API, delta, issueTitle, styleLabel } from "./proData";
const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";
const api = async (path, init = {}) => {
    const res = await fetch(`${API_BASE}${PRO_API}${path}`, {
        credentials: "include",
        ...init,
        headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
    });
    const json = await res.json().catch(() => null);
    return { ok: res.ok && !!json?.ok, status: res.status, json };
};
const dateFmt = (iso) => new Date(iso).toLocaleString(isFrench() ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short" });
export default function NexusProjectsPanel() {
    const { user, loading } = useAuthStore();
    const lang = isFrench() ? "fr" : "en";
    const [projects, setProjects] = useState(null);
    const [name, setName] = useState("");
    const [site, setSite] = useState("");
    const [markets, setMarkets] = useState(["CA-QC", "CA-EN"]);
    const [open, setOpen] = useState(null);
    const [history, setHistory] = useState({});
    const [result, setResult] = useState({});
    const [busy, setBusy] = useState(null);
    const [error, setError] = useState(null);
    async function load() {
        const r = await api("/projects");
        if (r.ok)
            setProjects(r.json.projects);
    }
    useEffect(() => {
        if (user)
            void load();
    }, [user]);
    if (loading)
        return null;
    if (!user) {
        return (_jsx(Card, { title: tr("Client projects", "Projets clients"), children: _jsxs("p", { style: { margin: 0, opacity: 0.8 }, children: [tr("Sign in to NOXEL360 to keep a project for each client site, with its before and after.", "Connectez-vous à NOXEL360 pour garder un projet par site client, avec son avant/après."), " ", _jsx("a", { href: "/app/account", style: { color: GREEN }, children: tr("Sign in", "Se connecter") })] }) }));
    }
    async function create(e) {
        e.preventDefault();
        if (!name.trim() || !site.trim())
            return;
        setError(null);
        const r = await api("/projects", { method: "POST", body: JSON.stringify({ name: name.trim(), siteUrl: site.trim(), markets }) });
        if (!r.ok) {
            setError(r.json?.error === "Invalid site address" ? tr("This address cannot be checked.", "Cette adresse ne peut pas être analysée.") : tr("The project could not be created.", "Le projet n'a pas pu être créé."));
            return;
        }
        setName("");
        setSite("");
        await load();
        setOpen(r.json.project.id);
    }
    async function show(id) {
        setOpen(open === id ? null : id);
        if (open !== id && !history[id]) {
            const r = await api(`/projects/${id}/snapshots`);
            if (r.ok)
                setHistory((h) => ({ ...h, [id]: r.json.snapshots }));
        }
    }
    async function check(id) {
        setBusy(id);
        setError(null);
        const r = await api(`/projects/${id}/check`, { method: "POST", body: "{}" });
        setBusy(null);
        if (!r.ok) {
            setError(r.status === 429
                ? tr("Too many checks. Try again in a few minutes.", "Trop d'analyses. Réessayez dans quelques minutes.")
                : r.json?.error === "The site could not be reached"
                    ? tr("The site could not be reached.", "Le site n'a pas répondu.")
                    : tr("The check could not run.", "L'analyse n'a pas pu se faire."));
            return;
        }
        setResult((x) => ({ ...x, [id]: r.json }));
        setHistory((h) => ({ ...h, [id]: [r.json.snapshot, ...(h[id] ?? [])].slice(0, 50) }));
    }
    async function remove(p) {
        const ok = window.confirm(tr(`Delete the project "${p.name}" and its history? This cannot be undone.`, `Supprimer le projet « ${p.name} » et son historique ? C'est définitif.`));
        if (!ok)
            return;
        const r = await api(`/projects/${p.id}`, { method: "DELETE" });
        if (r.ok)
            await load();
    }
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Client projects", "Projets clients"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("One project per client site. Each check keeps a summary (score, problems, AI visibility) so you can show the before and after. Pages are never stored.", "Un projet par site client. Chaque analyse garde un résumé (score, problèmes, visibilité IA) pour montrer l'avant/après. Le texte des pages n'est jamais gardé.") }), _jsxs("form", { onSubmit: create, style: { display: "grid", gap: 10 }, children: [_jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx("input", { value: name, onChange: (e) => setName(e.target.value), maxLength: 120, placeholder: tr("Client name", "Nom du client"), "aria-label": tr("Client name", "Nom du client"), style: { ...inputStyle, flex: "1 1 200px" } }), _jsx("input", { value: site, onChange: (e) => setSite(e.target.value), maxLength: 2048, placeholder: "exemple.ca", "aria-label": tr("Site address", "Adresse du site"), style: { ...inputStyle, flex: "2 1 260px" } })] }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: MARKETS.map((m) => (_jsx(Pill, { active: markets.includes(m.code), onClick: () => setMarkets((s) => (s.includes(m.code) ? s.filter((c) => c !== m.code) : [...s, m.code])), children: m.name[lang] }, m.code))) }), _jsx("div", { children: _jsx("button", { type: "submit", disabled: !name.trim() || !site.trim(), style: { padding: "10px 16px", borderRadius: 12, border: 0, background: GREEN, color: "#0b0b0b", fontWeight: 700, cursor: "pointer" }, children: tr("Add the project", "Ajouter le projet") }) })] }), error && _jsx("p", { style: { color: "#ff6b6b", margin: "12px 0 0" }, children: error })] }), projects?.length === 0 && _jsx("p", { style: { opacity: 0.7, margin: 0 }, children: tr("No project yet.", "Aucun projet pour l'instant.") }), projects?.map((p) => {
                const snaps = history[p.id] ?? [];
                const res = result[p.id];
                return (_jsxs(Card, { title: p.name, children: [_jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }, children: [_jsx("span", { style: { opacity: 0.75, fontSize: 14 }, children: p.siteUrl }), _jsx("span", { style: { opacity: 0.6, fontSize: 13 }, children: p.markets.map((c) => MARKETS.find((m) => m.code === c)?.name[lang] ?? c).join(" · ") })] }), (p.writingStyles.length > 0 || p.audience) && (_jsxs("div", { style: { opacity: 0.7, fontSize: 13, marginTop: 6 }, children: [tr("Writing: ", "Écriture : "), p.writingStyles.map((s) => styleLabel(s, lang)).join(", ") || "—", p.audience ? ` · ${p.audience}` : ""] })), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }, children: [_jsx(Pill, { active: true, onClick: () => void check(p.id), children: busy === p.id ? tr("Checking…", "Analyse…") : tr("Check now", "Analyser maintenant") }), _jsx(Pill, { onClick: () => void show(p.id), children: open === p.id ? tr("Hide history", "Masquer l'historique") : tr("History", "Historique") }), _jsx(Pill, { onClick: () => void remove(p), children: tr("Delete", "Supprimer") })] }), res && (_jsxs("div", { style: { display: "grid", gap: 6, marginTop: 14 }, children: [_jsx(Row, { label: tr("International score", "Score international"), value: `${res.snapshot.score}/100 ${res.comparison ? `(${delta(res.comparison.scoreDelta)})` : ""}` }), res.ai && _jsx(Row, { label: tr("AI visibility", "Visibilité IA"), value: `${res.ai.score}/100 ${res.comparison?.aiDelta != null ? `(${delta(res.comparison.aiDelta)})` : ""}` }), res.comparison && (_jsxs("div", { style: { fontSize: 14, marginTop: 6 }, children: [_jsx("b", { children: tr("Since the last check", "Depuis l'analyse précédente") }), res.comparison.fixed.length + res.comparison.aiFixed.length > 0 && (_jsxs("ul", { style: { margin: "6px 0", paddingInlineStart: 18, color: GREEN }, children: [res.comparison.fixed.map((c) => _jsxs("li", { children: [tr("Fixed: ", "Réglé : "), issueTitle(c, lang, res.previous)] }, c)), res.comparison.aiFixed.map((c) => _jsxs("li", { children: [tr("Fixed: ", "Réglé : "), AI_CHECK_LABEL[c]?.[lang] ?? c] }, c))] })), res.comparison.added.length + res.comparison.aiAdded.length > 0 && (_jsxs("ul", { style: { margin: "6px 0", paddingInlineStart: 18, color: "#ffc83c" }, children: [res.comparison.added.map((c) => _jsxs("li", { children: [tr("New: ", "Nouveau : "), issueTitle(c, lang, res.snapshot)] }, c)), res.comparison.aiAdded.map((c) => _jsxs("li", { children: [tr("New: ", "Nouveau : "), AI_CHECK_LABEL[c]?.[lang] ?? c] }, c))] })), res.comparison.remaining.length > 0 && (_jsx("p", { style: { margin: "6px 0", opacity: 0.75 }, children: tr(`${res.comparison.remaining.length} problem(s) still to fix.`, `${res.comparison.remaining.length} problème(s) encore à régler.`) }))] })), res.ai && (_jsxs("div", { style: { fontSize: 14, marginTop: 6 }, children: [_jsx("b", { children: tr("AI visibility", "Visibilité IA") }), _jsx("ul", { style: { margin: "6px 0", paddingInlineStart: 18 }, children: res.ai.checks.map((c) => (_jsxs("li", { style: { color: c.ok ? undefined : "#ffc83c" }, children: [c.ok ? "✓ " : "✗ ", AI_CHECK_LABEL[c.code]?.[lang] ?? c.code, " \u2014 ", c.detail[lang]] }, c.code))) }), _jsx("p", { style: { margin: 0, fontSize: 12, opacity: 0.6 }, children: res.ai.disclaimer[lang] })] }))] })), open === p.id && (_jsx("div", { style: { marginTop: 14 }, children: snaps.length === 0 ? (_jsx("p", { style: { margin: 0, opacity: 0.7 }, children: tr("No check yet.", "Aucune analyse pour l'instant.") })) : (_jsxs("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 13 }, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { style: { textAlign: "left", padding: 6 }, children: tr("Date", "Date") }), _jsx("th", { style: { textAlign: "left", padding: 6 }, children: tr("Score", "Score") }), _jsx("th", { style: { textAlign: "left", padding: 6 }, children: tr("AI visibility", "Visibilité IA") }), _jsx("th", { style: { textAlign: "left", padding: 6 }, children: tr("Problems", "Problèmes") })] }) }), _jsx("tbody", { children: snaps.map((s) => (_jsxs("tr", { style: { borderTop: "1px solid rgba(255,255,255,0.1)" }, children: [_jsx("td", { style: { padding: 6 }, children: dateFmt(s.checkedAt) }), _jsx("td", { style: { padding: 6 }, children: s.score }), _jsx("td", { style: { padding: 6 }, children: s.aiScore ?? "—" }), _jsx("td", { style: { padding: 6 }, children: Object.keys(s.summary.codes).length })] }, s.id))) })] })) }))] }, p.id));
            })] }));
}
