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

type Result = { market: string; lang: "fr" | "en"; style: string; text: string | null; informal: string[]; rewritten: boolean; error?: string };
type Quota = { configured: boolean; limit: number; used: number; remaining: number };
type ProjectLite = { id: string; name: string; writingStyles: string[]; audience: string | null };

export default function NexusRegionalPanel() {
  const { user, loading } = useAuthStore();
  const lang = isFrench() ? "fr" : "en";
  const [text, setText] = useState("");
  const [kind, setKind] = useState<string>("web");
  const [chosen, setChosen] = useState<string[]>(["CA-QC:fr", "CA-EN:en"]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [styles, setStyles] = useState<string[]>(["professional"]);
  const [audience, setAudience] = useState("");
  const [projects, setProjects] = useState<ProjectLite[]>([]);
  const [projectId, setProjectId] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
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
  function pickProject(id: string) {
    setProjectId(id);
    const p = projects.find((x) => x.id === id);
    if (p?.writingStyles.length) setStyles(p.writingStyles.slice(0, MAX_STYLES));
    if (p) setAudience(p.audience ?? "");
  }

  if (loading) return null;
  if (!user) {
    return (
      <Card title={tr("Regional content", "Contenu régionalisé")}>
        <p style={{ margin: 0, opacity: 0.8 }}>
          {tr("Sign in to NOXEL360 to adapt your texts for each market.", "Connectez-vous à NOXEL360 pour adapter vos textes à chaque marché.")}{" "}
          <a href="/app/account" style={{ color: GREEN }}>{tr("Sign in", "Se connecter")}</a>
        </p>
      </Card>
    );
  }

  const toggle = (k: string) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const toggleStyle = (id: string) =>
    setStyles((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : s.length < MAX_STYLES ? [...s, id] : s));
  const versions = chosen.length * styles.length;

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !chosen.length || versions > MAX_VERSIONS || busy) return;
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
        else if (res.status === 429) setError(tr("Too many requests. Wait a minute.", "Trop de demandes. Attendez une minute."));
        else if (res.status === 503) setError(tr("Regional content is not available yet.", "Le contenu régionalisé n'est pas encore offert."));
        else setError(tr("The texts could not be adapted. Try again later.", "Les textes n'ont pas pu être adaptés. Réessayez plus tard."));
        return;
      }
      setResults(json.results as Result[]);
      setSaved(json.savedToProject ? projects.find((p) => p.id === json.savedToProject)?.name ?? null : null);
      if (json.savedToProject)
        setProjects((ps) => ps.map((p) => (p.id === json.savedToProject ? { ...p, writingStyles: styles, audience: audience.trim() || null } : p)));
      if (quota) setQuota({ ...quota, remaining: json.remaining, used: quota.limit - json.remaining });
    } catch {
      setError(tr("The texts could not be adapted. Try again later.", "Les textes n'ont pas pu être adaptés. Réessayez plus tard."));
    } finally {
      setBusy(false);
    }
  }

  async function copy(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Regional content", "Contenu régionalisé")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Paste a text and pick your markets. NEXUS writes a version for each one, with its words, formats and tone. In Quebec: professional French with Quebec usage words only, never slang. Read each version before you publish it.",
            "Collez un texte et choisissez vos marchés. NEXUS écrit une version pour chacun, avec ses mots, ses formats et son ton. Au Québec : un français professionnel avec seulement le vocabulaire québécois d'usage, jamais de familier. Relisez chaque version avant de la publier."
          )}
        </p>
        <form onSubmit={run} style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {CONTENT_KINDS.map((k) => (
              <Pill key={k.id} active={kind === k.id} onClick={() => setKind(k.id)}>
                {k[lang]}
              </Pill>
            ))}
          </div>
          {projects.length > 0 && (
            <select value={projectId} onChange={(e) => pickProject(e.target.value)} aria-label={tr("Client", "Client")} style={{ ...inputStyle, maxWidth: 360 }}>
              <option value="">{tr("No client project", "Aucun projet client")}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <div>
            <div style={{ fontSize: 13, opacity: 0.75, marginBottom: 6 }}>
              {tr(`Writing styles (up to ${MAX_STYLES}, one version each)`, `Styles d'écriture (jusqu'à ${MAX_STYLES}, une version pour chacun)`)}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {WRITING_STYLES.map((st) => (
                <Pill key={st.id} active={styles.includes(st.id)} onClick={() => toggleStyle(st.id)} title={lang === "fr" ? st.hintFr : st.hintEn}>
                  {st[lang]}
                </Pill>
              ))}
            </div>
          </div>
          <input
            value={audience}
            onChange={(e) => setAudience(e.target.value.slice(0, 300))}
            placeholder={tr("Who reads it? e.g. teen clothing store, seniors, insurance clients", "Qui lit ? Ex. boutique de vêtements pour adolescents, aînés, clients d'une courtière d'assurance")}
            aria-label={tr("Audience", "Public")}
            style={inputStyle}
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT))}
            rows={8}
            placeholder={tr("Your text, in French or English", "Votre texte, en français ou en anglais")}
            aria-label={tr("Text to adapt", "Texte à adapter")}
            style={{ ...inputStyle, width: "100%", resize: "vertical", fontFamily: "inherit" }}
          />
          <div style={{ fontSize: 12, opacity: 0.6 }}>
            {text.length} / {MAX_TEXT}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {REGIONAL_TARGETS.map((t) => (
              <Pill key={targetKey(t)} active={chosen.includes(targetKey(t))} onClick={() => toggle(targetKey(t))}>
                {t[lang]}
              </Pill>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={busy || !text.trim() || !chosen.length || versions > MAX_VERSIONS}
              style={{ padding: "10px 16px", borderRadius: 12, border: 0, background: GREEN, color: "#0b0b0b", fontWeight: 700, cursor: busy ? "wait" : "pointer" }}
            >
              {busy ? tr("Writing…", "Rédaction…") : tr("Adapt the text", "Adapter le texte")}
            </button>
            <span style={{ fontSize: 13, opacity: versions > MAX_VERSIONS ? 1 : 0.7, color: versions > MAX_VERSIONS ? "#ffc83c" : undefined }}>
              {versions > MAX_VERSIONS
                ? tr(`${versions} versions: ${MAX_VERSIONS} at most per request`, `${versions} versions : ${MAX_VERSIONS} au plus par demande`)
                : tr(`${versions} version(s)`, `${versions} version(s)`)}
            </span>
            {quota?.configured && (
              <span style={{ fontSize: 13, opacity: 0.7 }}>
                {tr(`${quota.remaining} of ${quota.limit} texts left today`, `${quota.remaining} textes sur ${quota.limit} restants aujourd'hui`)}
              </span>
            )}
          </div>
        </form>
        {error && <p style={{ color: "#ff6b6b", margin: "12px 0 0" }}>{error}</p>}
        {saved && (
          <p style={{ color: GREEN, margin: "12px 0 0", fontSize: 13 }}>
            {tr(`Styles and audience saved for ${saved}.`, `Styles et public gardés pour ${saved}.`)}
          </p>
        )}
      </Card>

      {results && (
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
          {results.map((r) => {
            const key = `${targetKey(r)}:${r.style}`;
            return (
              <Card key={key} title={`${targetLabel(r, lang)} · ${styleLabel(r.style, lang)}`}>
                {r.text ? (
                  <>
                    <div style={{ whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.55 }} lang={r.market === "CA-QC" ? "fr-CA" : r.lang}>
                      {r.text}
                    </div>
                    {(kind === "ad" || kind === "social") &&
                      (() => {
                        const f = checkAd(r.text!, MARKET_AD_REGIONS[r.market] ?? []);
                        return f.length > 0 ? (
                          <div style={{ marginTop: 10 }}>
                            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>{tr("Advertising standards:", "Normes publicitaires :")}</div>
                            <AdFindings findings={f} compact />
                          </div>
                        ) : null;
                      })()}
                    {r.informal.length > 0 && (
                      <p style={{ color: "#ffc83c", fontSize: 13, margin: "10px 0 0" }}>
                        {tr("Informal words remain: ", "Mots familiers restants : ")}
                        {r.informal.join(", ")}
                      </p>
                    )}
                    <div style={{ marginTop: 10 }}>
                      <Pill onClick={() => copy(key, r.text!)}>{copied === key ? tr("Copied", "Copié") : tr("Copy", "Copier")}</Pill>
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, opacity: 0.75 }}>
                    {r.error === "refused"
                      ? tr("This text could not be adapted for this market.", "Ce texte n'a pas pu être adapté pour ce marché.")
                      : tr("This version failed. It was not counted. Try again.", "Cette version a échoué. Elle n'a pas été comptée. Réessayez.")}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
