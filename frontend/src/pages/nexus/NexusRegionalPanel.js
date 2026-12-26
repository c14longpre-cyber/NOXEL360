import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — onglet « Contenu régionalisé » (idée 10 de la v3).
 * Adapte un texte pour chaque marché choisi avec Claude Sonnet 5.6, côté serveur.
 * Compte obligatoire ; limite de textes par jour affichée.
 */
import { useEffect, useState } from "react";
import { useAuthStore } from "../../auth/AuthStore";
import { Card, GREEN, Pill, inputStyle, isFrench, tr } from "./ui";
import { CONTENT_KINDS, MAX_TEXT, PRO_API, REGIONAL_TARGETS, targetKey, targetLabel } from "./proData";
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
    useEffect(() => {
        if (!user)
            return;
        fetch(`${API_BASE}${PRO_API}/ai/quota`, { credentials: "include" })
            .then((r) => r.json())
            .then((j) => j?.ok && setQuota(j))
            .catch(() => setQuota(null));
    }, [user]);
    if (loading)
        return null;
    if (!user) {
        return (_jsx(Card, { title: tr("Regional content", "Contenu régionalisé"), children: _jsxs("p", { style: { margin: 0, opacity: 0.8 }, children: [tr("Sign in to NOXEL360 to adapt your texts for each market.", "Connectez-vous à NOXEL360 pour adapter vos textes à chaque marché."), " ", _jsx("a", { href: "/app/account", style: { color: GREEN }, children: tr("Sign in", "Se connecter") })] }) }));
    }
    const toggle = (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
    async function run(e) {
        e.preventDefault();
        if (!text.trim() || !chosen.length || busy)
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
                body: JSON.stringify({ text: text.trim(), kind, targets }),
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
    return (_jsxs("div", { style: { display: "grid", gap: 16 }, children: [_jsxs(Card, { title: tr("Regional content", "Contenu régionalisé"), children: [_jsx("p", { style: { margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }, children: tr("Paste a text and pick your markets. NEXUS writes a version for each one, with its words, formats and tone. In Quebec: professional French with Quebec usage words only, never slang. Read each version before you publish it.", "Collez un texte et choisissez vos marchés. NEXUS écrit une version pour chacun, avec ses mots, ses formats et son ton. Au Québec : un français professionnel avec seulement le vocabulaire québécois d'usage, jamais de familier. Relisez chaque version avant de la publier.") }), _jsxs("form", { onSubmit: run, style: { display: "grid", gap: 12 }, children: [_jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: CONTENT_KINDS.map((k) => (_jsx(Pill, { active: kind === k.id, onClick: () => setKind(k.id), children: k[lang] }, k.id))) }), _jsx("textarea", { value: text, onChange: (e) => setText(e.target.value.slice(0, MAX_TEXT)), rows: 8, placeholder: tr("Your text, in French or English", "Votre texte, en français ou en anglais"), "aria-label": tr("Text to adapt", "Texte à adapter"), style: { ...inputStyle, width: "100%", resize: "vertical", fontFamily: "inherit" } }), _jsxs("div", { style: { fontSize: 12, opacity: 0.6 }, children: [text.length, " / ", MAX_TEXT] }), _jsx("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: REGIONAL_TARGETS.map((t) => (_jsx(Pill, { active: chosen.includes(targetKey(t)), onClick: () => toggle(targetKey(t)), children: t[lang] }, targetKey(t)))) }), _jsxs("div", { style: { display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }, children: [_jsx("button", { type: "submit", disabled: busy || !text.trim() || !chosen.length, style: { padding: "10px 16px", borderRadius: 12, border: 0, background: GREEN, color: "#0b0b0b", fontWeight: 700, cursor: busy ? "wait" : "pointer" }, children: busy ? tr("Writing…", "Rédaction…") : tr("Adapt the text", "Adapter le texte") }), quota?.configured && (_jsx("span", { style: { fontSize: 13, opacity: 0.7 }, children: tr(`${quota.remaining} of ${quota.limit} texts left today`, `${quota.remaining} textes sur ${quota.limit} restants aujourd'hui`) }))] })] }), error && _jsx("p", { style: { color: "#ff6b6b", margin: "12px 0 0" }, children: error })] }), results && (_jsx("div", { style: { display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }, children: results.map((r) => {
                    const key = targetKey(r);
                    return (_jsx(Card, { title: targetLabel(r, lang), children: r.text ? (_jsxs(_Fragment, { children: [_jsx("div", { style: { whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.55 }, lang: r.market === "CA-QC" ? "fr-CA" : r.lang, children: r.text }), r.informal.length > 0 && (_jsxs("p", { style: { color: "#ffc83c", fontSize: 13, margin: "10px 0 0" }, children: [tr("Informal words remain: ", "Mots familiers restants : "), r.informal.join(", ")] })), _jsx("div", { style: { marginTop: 10 }, children: _jsx(Pill, { onClick: () => copy(key, r.text), children: copied === key ? tr("Copied", "Copié") : tr("Copy", "Copier") }) })] })) : (_jsx("p", { style: { margin: 0, opacity: 0.75 }, children: r.error === "refused"
                                ? tr("This text could not be adapted for this market.", "Ce texte n'a pas pu être adapté pour ce marché.")
                                : tr("This version failed. It was not counted. Try again.", "Cette version a échoué. Elle n'a pas été comptée. Réessayez.") })) }, key));
                }) }))] }));
}
