import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Contenu régionalisé » (idée 10 de la v3).
 * Adapte un texte pour chaque marché choisi avec Claude Sonnet 5.6, côté serveur.
 * Compte obligatoire ; limite de textes par jour affichée.
 */
import { useEffect, useState } from "react";
import { checkAd } from "../../nexus-core/adCheck";
import { MARKET_AD_REGIONS } from "../../nexus-core/adRules";
import AdFindings from "./AdFindings";
import { useAuthStore } from "../../auth/AuthStore";
import { Card, GREEN, Pill, inputStyle, isFrench, tr } from "./ui";
import { CONTENT_KINDS, MAX_STYLES, MAX_TEXT, MAX_VERSIONS, PRO_API, REGIONAL_TARGETS, WRITING_STYLES, styleLabel, targetKey, targetLabel } from "./proData";
const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";
export default function NexusRegionalPanel() {
    const { user, loading } = useAuthStore();
    const lang = isFrench() ? "fr" : "en";
    const [text, setText] = useState("");
    const [kind, setKind] = useState("web");
    const [chosen, setChosen] = useState(["CA-QC:fr", "CA-EN:en"]);
    const [quota, setQuota] = useState(null);
    const [results, setResults] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(null);
    const [styles, setStyles] = useState(["professional"]);
    const [audience, setAudience] = useState("");
    const [projects, setProjects] = useState([]);
    const [projectId, setProjectId] = useState("");
    const [saved, setSaved] = useState(null);
    useEffect(() => {
        if (!user)
            return;
        fetch(`${API_BASE}${PRO_API}/ai/quota`, { credentials: "include" })
            .then((r) => r.json())
            .then((j) => j?.ok && setQuota(j))
            .catch(() => setQuota(null));
        fetch(`${API_BASE}${PRO_API}/projects`, { credentials: "include" })
            .then((r) => r.json())
            .then((j) => j?.ok && setProjects(j.projects))
            .catch(() => setProjects([]));
    }, [user]);
    // Un client choisi : on reprend les styles et le public gardés pour lui.
    function pickProject(id) {
        setProjectId(id);
        const p = projects.find((x) => x.id === id);
        if (p?.writingStyles.length)
            setStyles(p.writingStyles.slice(0, MAX_STYLES));
        if (p)
            setAudience(p.audience ?? "");
    }
    if (loading)
        return null;
    if (!user) {
        return (_jsx(Card, { title: tr("Regional content", "Contenu régionalisé"), children: _jsxs("p", { style: { margin: 0, opacity: 0.8 }, children: [tr("Sign in to NOXEL360 to adapt your texts for each market.", "Connectez-vous à NOXEL360 pour adapter vos textes à chaque marché."), " ", _jsx("a", { href: "/app/account", style: { color: GREEN }, children: tr("Sign in", "Se connecter") })] }) }));
    }
    const toggle = (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
    const toggleStyle = (id) => setStyles((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : s.length < MAX_STYLES ? [...s, id] : s));
    const versions = chosen.length * styles.length;
    async function run(e) {
        e.preventDefault();
        if (!text.trim() || !chosen.length || versions > MAX_VERSIONS || busy)
            return;
        setBusy(true);
        setError(null);
        setResults(null);
        try {
            const targets = REGIONAL_TARGETS.filter((t) => chosen.includes(targetKey(t))).map(({ market, lang: l }) => ({ market, lang: l }));
            const res = await fetch(`${API_BASE}${PRO_API}/ai/regional`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ text: text.trim(), kind, targets, styles, audience: audience.trim() || null, projectId: projectId || null }),
            });
            const json = await res.json().catch(() => null);
            if (!res.ok || !json?.ok) {
                if (res.status === 429 && json?.error === "Daily limit reached")
                    setError(tr("You've used all of today's texts. The counter resets at midnight (Toronto time).", "Vous avez utilisé tous les textes d'aujourd'hui. Le compteur repart à minuit (heure de Toronto)."));
                else if (res.status === 429)
                    setError(tr("Too many requests. Wait a minute.", "Trop de demandes. Attendez une minute."));
                else if (res.status === 503)
                    setError(tr("Regional content is not available yet.", "Le contenu régionalisé n'est pas encore offert."));
                else
                    setError(tr("The texts could not be adapted. Try again later.", "Les textes n'ont pas pu être adaptés. Réessayez plus tard."));
                return;
            }
            setResults(json.results);
            setSaved(json.savedToProject ? projects.find((p) => p.id === json.savedToProject)?.name ?? null : null);
            if (json.savedToProject)
                setProjects((ps) => ps.map((p) => (p.id === json.savedToProject ? { ...p, writingStyles: styles, audience: audience.trim() || null } : p)));
            if (quota)
                setQuota({ ...quota, remaining: json.remaining, used: quota.limit - json.remaining });
        }
        catch {
            setError(tr("The texts could not be adapted. Try again later.", "Les textes n'ont pas pu être adaptés. Réessayez plus tard."));
        }
        finally {
            setBusy(false);
        }
    }
    async function copy(key, value) {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(key);
            setTimeout(() => setCopied(null), 2000);
        }
        catch {
            setCopied(null);
        }
    }
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Regional content", "Contenu régionalisé"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Paste a text and pick your markets. NEXUS writes a version for each one, with its words, formats and tone. In Quebec: professional French with Quebec usage words only, never slang. Read each version before you publish it.", "Collez un texte et choisissez vos marchés. NEXUS écrit une version pour chacun, avec ses mots, ses formats et son ton. Au Québec : un français professionnel avec seulement le vocabulaire québécois d'usage, jamais de familier. Relisez chaque version avant de la publier.") }), _jsxs("form", { onSubmit: run, style: { display: "grid", gap: 12 }, children: [_jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: CONTENT_KINDS.map((k) => (_jsx(Pill, { active: kind === k.id, onClick: () => setKind(k.id), children: k[lang] }, k.id))) }), projects.length > 0 && (_jsxs("select", { value: projectId, onChange: (e) => pickProject(e.target.value), "aria-label": tr("Client", "Client"), style: { ...inputStyle, maxWidth: 360 }, children: [_jsx("option", { value: "", children: tr("No client project", "Aucun projet client") }), projects.map((p) => (_jsx("option", { value: p.id, children: p.name }, p.id)))] })), _jsxs("div", { children: [_jsx("div", { style: { fontSize: 13, opacity: 0.75, marginBottom: 6 }, children: tr(`Writing styles (up to ${MAX_STYLES}, one version each)`, `Styles d'écriture (jusqu'à ${MAX_STYLES}, une version pour chacun)`) }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: WRITING_STYLES.map((st) => (_jsx(Pill, { active: styles.includes(st.id), onClick: () => toggleStyle(st.id), title: lang === "fr" ? st.hintFr : st.hintEn, children: st[lang] }, st.id))) })] }), _jsx("input", { value: audience, onChange: (e) => setAudience(e.target.value.slice(0, 300)), placeholder: tr("Who reads it? e.g. teen clothing store, seniors, insurance clients", "Qui lit ? Ex. boutique de vêtements pour adolescents, aînés, clients d'une courtière d'assurance"), "aria-label": tr("Audience", "Public"), style: inputStyle }), _jsx("textarea", { value: text, onChange: (e) => setText(e.target.value.slice(0, MAX_TEXT)), rows: 8, placeholder: tr("Your text, in French or English", "Votre texte, en français ou en anglais"), "aria-label": tr("Text to adapt", "Texte à adapter"), style: { ...inputStyle, width: "100%", resize: "vertical", fontFamily: "inherit" } }), _jsxs("div", { style: { fontSize: 12, opacity: 0.6 }, children: [text.length, " / ", MAX_TEXT] }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: REGIONAL_TARGETS.map((t) => (_jsx(Pill, { active: chosen.includes(targetKey(t)), onClick: () => toggle(targetKey(t)), children: t[lang] }, targetKey(t)))) }), _jsxs("div", { style: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }, children: [_jsx("button", { type: "submit", disabled: busy || !text.trim() || !chosen.length || versions > MAX_VERSIONS, style: { padding: "10px 16px", borderRadius: 12, border: 0, background: GREEN, color: "#0b0b0b", fontWeight: 700, cursor: busy ? "wait" : "pointer" }, children: busy ? tr("Writing…", "Rédaction…") : tr("Adapt the text", "Adapter le texte") }), _jsx("span", { style: { fontSize: 13, opacity: versions > MAX_VERSIONS ? 1 : 0.7, color: versions > MAX_VERSIONS ? "#ffc83c" : undefined }, children: versions > MAX_VERSIONS
                                            ? tr(`${versions} versions: ${MAX_VERSIONS} at most per request`, `${versions} versions : ${MAX_VERSIONS} au plus par demande`)
                                            : tr(`${versions} version(s)`, `${versions} version(s)`) }), quota?.configured && (_jsx("span", { style: { fontSize: 13, opacity: 0.7 }, children: tr(`${quota.remaining} of ${quota.limit} texts left today`, `${quota.remaining} textes sur ${quota.limit} restants aujourd'hui`) }))] })] }), error && _jsx("p", { style: { color: "#ff6b6b", margin: "12px 0 0" }, children: error }), saved && (_jsx("p", { style: { color: GREEN, margin: "12px 0 0", fontSize: 13 }, children: tr(`Styles and audience saved for ${saved}.`, `Styles et public gardés pour ${saved}.`) }))] }), results && (_jsx("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }, children: results.map((r) => {
                    const key = `${targetKey(r)}:${r.style}`;
                    return (_jsx(Card, { title: `${targetLabel(r, lang)} · ${styleLabel(r.style, lang)}`, children: r.text ? (_jsxs(_Fragment, { children: [_jsx("div", { style: { whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.55 }, lang: r.market === "CA-QC" ? "fr-CA" : r.lang, children: r.text }), (kind === "ad" || kind === "social") &&
                                    (() => {
                                        const f = checkAd(r.text, MARKET_AD_REGIONS[r.market] ?? []);
                                        return f.length > 0 ? (_jsxs("div", { style: { marginTop: 10 }, children: [_jsx("div", { style: { fontSize: 12, opacity: 0.7, marginBottom: 4 }, children: tr("Advertising standards:", "Normes publicitaires :") }), _jsx(AdFindings, { findings: f, compact: true })] })) : null;
                                    })(), r.informal.length > 0 && (_jsxs("p", { style: { color: "#ffc83c", fontSize: 13, margin: "10px 0 0" }, children: [tr("Informal words remain: ", "Mots familiers restants : "), r.informal.join(", ")] })), _jsx("div", { style: { marginTop: 10 }, children: _jsx(Pill, { onClick: () => copy(key, r.text), children: copied === key ? tr("Copied", "Copié") : tr("Copy", "Copier") }) })] })) : (_jsx("p", { style: { margin: 0, opacity: 0.75 }, children: r.error === "refused"
                                ? tr("This text could not be adapted for this market.", "Ce texte n'a pas pu être adapté pour ce marché.")
                                : tr("This version failed. It was not counted. Try again.", "Cette version a échoué. Elle n'a pas été comptée. Réessayez.") })) }, key));
                }) }))] }));
}
