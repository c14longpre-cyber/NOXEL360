/**
 * NOXEL NEXUS — onglet « Projets clients » (idées 11 et 12 de la v3) : un projet
 * par site client, gardé sur le serveur avec le compte. Chaque analyse garde un
 * résumé (score, problèmes, visibilité IA) pour l'avant/après.
 */
import { useEffect, useState } from "react";
import { useAuthStore } from "../../auth/AuthStore";
import { MARKETS } from "../../nexus-core/markets";
import { Card, GREEN, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import { AI_CHECK_LABEL, PRO_API, delta, issueTitle, styleLabel, type Snapshot } from "./proData";

const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";

type Project = { id: string; name: string; siteUrl: string; markets: string[]; notes: string | null; writingStyles: string[]; audience: string | null; updatedAt: string };
type Comparison = { scoreDelta: number; aiDelta: number | null; fixed: string[]; added: string[]; remaining: string[]; aiFixed: string[]; aiAdded: string[] };
type AiCheck = { code: string; ok: boolean; detail: { fr: string; en: string } };
type CheckResult = { snapshot: Snapshot; previous: Snapshot | null; comparison: Comparison | null; ai: { score: number; checks: AiCheck[]; disclaimer: { fr: string; en: string } } | null };

const api = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(`${API_BASE}${PRO_API}${path}`, {
    credentials: "include",
    ...init,
    headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) },
  });
  const json = await res.json().catch(() => null);
  return { ok: res.ok && !!json?.ok, status: res.status, json };
};

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleString(isFrench() ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short" });

export default function NexusProjectsPanel() {
  const { user, loading } = useAuthStore();
  const lang = isFrench() ? "fr" : "en";
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [name, setName] = useState("");
  const [site, setSite] = useState("");
  const [markets, setMarkets] = useState<string[]>(["CA-QC", "CA-EN"]);
  const [open, setOpen] = useState<string | null>(null);
  const [history, setHistory] = useState<Record<string, Snapshot[]>>({});
  const [result, setResult] = useState<Record<string, CheckResult>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const r = await api("/projects");
    if (r.ok) setProjects(r.json.projects);
  }
  useEffect(() => {
    if (user) void load();
  }, [user]);

  if (loading) return null;
  if (!user) {
    return (
      <Card title={tr("Client projects", "Projets clients")}>
        <p style={{ margin: 0, opacity: 0.8 }}>
          {tr("Sign in to NOXEL360 to keep a project for each client site, with its before and after.", "Connectez-vous à NOXEL360 pour garder un projet par site client, avec son avant/après.")}{" "}
          <a href="/app/account" style={{ color: GREEN }}>{tr("Sign in", "Se connecter")}</a>
        </p>
      </Card>
    );
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !site.trim()) return;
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

  async function show(id: string) {
    setOpen(open === id ? null : id);
    if (open !== id && !history[id]) {
      const r = await api(`/projects/${id}/snapshots`);
      if (r.ok) setHistory((h) => ({ ...h, [id]: r.json.snapshots }));
    }
  }

  async function check(id: string) {
    setBusy(id);
    setError(null);
    const r = await api(`/projects/${id}/check`, { method: "POST", body: "{}" });
    setBusy(null);
    if (!r.ok) {
      setError(
        r.status === 429
          ? tr("Too many checks. Try again in a few minutes.", "Trop d'analyses. Réessayez dans quelques minutes.")
          : r.json?.error === "The site could not be reached"
            ? tr("The site could not be reached.", "Le site n'a pas répondu.")
            : tr("The check could not run.", "L'analyse n'a pas pu se faire.")
      );
      return;
    }
    setResult((x) => ({ ...x, [id]: r.json }));
    setHistory((h) => ({ ...h, [id]: [r.json.snapshot, ...(h[id] ?? [])].slice(0, 50) }));
  }

  async function remove(p: Project) {
    const ok = window.confirm(
      tr(`Delete the project "${p.name}" and its history? This cannot be undone.`, `Supprimer le projet « ${p.name} » et son historique ? C'est définitif.`)
    );
    if (!ok) return;
    const r = await api(`/projects/${p.id}`, { method: "DELETE" });
    if (r.ok) await load();
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Client projects", "Projets clients")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "One project per client site. Each check keeps a summary (score, problems, AI visibility) so you can show the before and after. Pages are never stored.",
            "Un projet par site client. Chaque analyse garde un résumé (score, problèmes, visibilité IA) pour montrer l'avant/après. Le texte des pages n'est jamais gardé."
          )}
        </p>
        <form onSubmit={create} style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder={tr("Client name", "Nom du client")} aria-label={tr("Client name", "Nom du client")} style={{ ...inputStyle, flex: "1 1 200px" }} />
            <input value={site} onChange={(e) => setSite(e.target.value)} maxLength={2048} placeholder="exemple.ca" aria-label={tr("Site address", "Adresse du site")} style={{ ...inputStyle, flex: "2 1 260px" }} />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {MARKETS.map((m) => (
              <Pill key={m.code} active={markets.includes(m.code)} onClick={() => setMarkets((s) => (s.includes(m.code) ? s.filter((c) => c !== m.code) : [...s, m.code]))}>
                {m.name[lang]}
              </Pill>
            ))}
          </div>
          <div>
            <button type="submit" disabled={!name.trim() || !site.trim()} style={{ padding: "10px 16px", borderRadius: 12, border: 0, background: GREEN, color: "#0b0b0b", fontWeight: 700, cursor: "pointer" }}>
              {tr("Add the project", "Ajouter le projet")}
            </button>
          </div>
        </form>
        {error && <p style={{ color: "#ff6b6b", margin: "12px 0 0" }}>{error}</p>}
      </Card>

      {projects?.length === 0 && <p style={{ opacity: 0.7, margin: 0 }}>{tr("No project yet.", "Aucun projet pour l'instant.")}</p>}

      {projects?.map((p) => {
        const snaps = history[p.id] ?? [];
        const res = result[p.id];
        return (
          <Card key={p.id} title={p.name}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ opacity: 0.75, fontSize: 14 }}>{p.siteUrl}</span>
              <span style={{ opacity: 0.6, fontSize: 13 }}>{p.markets.map((c) => MARKETS.find((m) => m.code === c)?.name[lang] ?? c).join(" · ")}</span>
            </div>
            {(p.writingStyles.length > 0 || p.audience) && (
              <div style={{ opacity: 0.7, fontSize: 13, marginTop: 6 }}>
                {tr("Writing: ", "Écriture : ")}
                {p.writingStyles.map((s) => styleLabel(s, lang)).join(", ") || "—"}
                {p.audience ? ` · ${p.audience}` : ""}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <Pill active onClick={() => void check(p.id)}>{busy === p.id ? tr("Checking…", "Analyse…") : tr("Check now", "Analyser maintenant")}</Pill>
              <Pill onClick={() => void show(p.id)}>{open === p.id ? tr("Hide history", "Masquer l'historique") : tr("History", "Historique")}</Pill>
              <Pill onClick={() => void remove(p)}>{tr("Delete", "Supprimer")}</Pill>
            </div>

            {res && (
              <div style={{ display: "grid", gap: 6, marginTop: 14 }}>
                <Row label={tr("International score", "Score international")} value={`${res.snapshot.score}/100 ${res.comparison ? `(${delta(res.comparison.scoreDelta)})` : ""}`} />
                {res.ai && <Row label={tr("AI visibility", "Visibilité IA")} value={`${res.ai.score}/100 ${res.comparison?.aiDelta != null ? `(${delta(res.comparison.aiDelta)})` : ""}`} />}
                {res.comparison && (
                  <div style={{ fontSize: 14, marginTop: 6 }}>
                    <b>{tr("Since the last check", "Depuis l'analyse précédente")}</b>
                    {res.comparison.fixed.length + res.comparison.aiFixed.length > 0 && (
                      <ul style={{ margin: "6px 0", paddingInlineStart: 18, color: GREEN }}>
                        {res.comparison.fixed.map((c) => <li key={c}>{tr("Fixed: ", "Réglé : ")}{issueTitle(c, lang, res.previous)}</li>)}
                        {res.comparison.aiFixed.map((c) => <li key={c}>{tr("Fixed: ", "Réglé : ")}{AI_CHECK_LABEL[c]?.[lang] ?? c}</li>)}
                      </ul>
                    )}
                    {res.comparison.added.length + res.comparison.aiAdded.length > 0 && (
                      <ul style={{ margin: "6px 0", paddingInlineStart: 18, color: "#ffc83c" }}>
                        {res.comparison.added.map((c) => <li key={c}>{tr("New: ", "Nouveau : ")}{issueTitle(c, lang, res.snapshot)}</li>)}
                        {res.comparison.aiAdded.map((c) => <li key={c}>{tr("New: ", "Nouveau : ")}{AI_CHECK_LABEL[c]?.[lang] ?? c}</li>)}
                      </ul>
                    )}
                    {res.comparison.remaining.length > 0 && (
                      <p style={{ margin: "6px 0", opacity: 0.75 }}>
                        {tr(`${res.comparison.remaining.length} problem(s) still to fix.`, `${res.comparison.remaining.length} problème(s) encore à régler.`)}
                      </p>
                    )}
                  </div>
                )}
                {res.ai && (
                  <div style={{ fontSize: 14, marginTop: 6 }}>
                    <b>{tr("AI visibility", "Visibilité IA")}</b>
                    <ul style={{ margin: "6px 0", paddingInlineStart: 18 }}>
                      {res.ai.checks.map((c) => (
                        <li key={c.code} style={{ color: c.ok ? undefined : "#ffc83c" }}>
                          {c.ok ? "✓ " : "✗ "}
                          {AI_CHECK_LABEL[c.code]?.[lang] ?? c.code} — {c.detail[lang]}
                        </li>
                      ))}
                    </ul>
                    <p style={{ margin: 0, fontSize: 12, opacity: 0.6 }}>{res.ai.disclaimer[lang]}</p>
                  </div>
                )}
              </div>
            )}

            {open === p.id && (
              <div style={{ marginTop: 14 }}>
                {snaps.length === 0 ? (
                  <p style={{ margin: 0, opacity: 0.7 }}>{tr("No check yet.", "Aucune analyse pour l'instant.")}</p>
                ) : (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left", padding: 6 }}>{tr("Date", "Date")}</th>
                        <th style={{ textAlign: "left", padding: 6 }}>{tr("Score", "Score")}</th>
                        <th style={{ textAlign: "left", padding: 6 }}>{tr("AI visibility", "Visibilité IA")}</th>
                        <th style={{ textAlign: "left", padding: 6 }}>{tr("Problems", "Problèmes")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snaps.map((s) => (
                        <tr key={s.id} style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                          <td style={{ padding: 6 }}>{dateFmt(s.checkedAt)}</td>
                          <td style={{ padding: 6 }}>{s.score}</td>
                          <td style={{ padding: 6 }}>{s.aiScore ?? "—"}</td>
                          <td style={{ padding: 6 }}>{Object.keys(s.summary.codes).length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
