/**
 * NOXEL NEXUS — onglet « NEXUS Readiness Score » (v3) : contrôle technique complet d'un site.
 * Lit chaque dimension chez l'outil NOXEL qui la fait déjà (NOXEL SEO pour la conformité,
 * le SEO et l'IA, et l'expérience ; NEXUS pour la publicité et la confiance), puis calcule
 * un score global et un plan d'action. Le navigateur appelle les outils publics et gratuits :
 * rien n'est gardé par NEXUS. Réputation : première version (ce que le site dit de l'entreprise).
 */
import { useState } from "react";
import { Card, GREEN, Pill, inputStyle, isFrench, tr } from "./ui";
import {
  DIMENSIONS,
  READINESS_MARKETS,
  actionPlan,
  adsFrom,
  domainOf,
  legalFrom,
  readinessScore,
  reputationDimFrom,
  seoAiFrom,
  trustDimFrom,
  uxFrom,
  type Dimension,
  type DimCode,
} from "./readiness";
import { ELEMENTS, SECTORS, dossierHtml, proofPlan, radarFrom, sectorFrom } from "./growth";

const NEXUS_API = import.meta.env.VITE_API_URL || "https://api.noxel360.com";
const SEO_API = "https://api.noxelseo.com";

const color = (n: number | null) => (n === null ? "rgba(255,255,255,0.4)" : n >= 80 ? GREEN : n >= 55 ? "#ffc83c" : "#ff6b6b");

async function getJson(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; json: any }> {
  const res = await fetch(url, { credentials: "omit", ...init, headers: { Accept: "application/json", ...(init?.headers ?? {}) } });
  return { ok: res.ok, status: res.status, json: await res.json().catch(() => null) };
}

export default function NexusReadinessPanel() {
  const lang = isFrench() ? "fr" : "en";
  const [url, setUrl] = useState("");
  const [market, setMarket] = useState("qc");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dims, setDims] = useState<Dimension[] | null>(null);
  const [notYet, setNotYet] = useState<{ fr: string; en: string }[]>([]);
  const [sector, setSector] = useState("");
  const [trustReport, setTrustReport] = useState<any>(null);
  const [checkedSite, setCheckedSite] = useState("");

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    const domain = domainOf(url);
    if (!domain || busy) {
      if (!domain) setError(tr("Enter a website address.", "Entrez l'adresse d'un site."));
      return;
    }
    const m = READINESS_MARKETS.find((x) => x.code === market) ?? READINESS_MARKETS[0];
    const site = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    setBusy(true);
    setError(null);
    setDims(null);
    const fail = (code: DimCode, why: string): Dimension => ({ code, score: null, status: "error", actions: [], error: why });
    const reason = (r: { status: number; json: any }) =>
      r.status === 429 ? tr("Daily limit reached, try again later.", "Limite atteinte, réessayez plus tard.") : r.json?.error || tr("The check did not answer.", "La vérification n'a pas répondu.");

    const trustP = getJson(`${NEXUS_API}/api/nexus/trust-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: site, adRegions: m.ads }),
    }).catch(() => null);
    const legalP = getJson(`${SEO_API}/api/conformite/scan?url=${encodeURIComponent(site)}&region=${m.legal}&lang=${lang}`).catch(() => null);
    const aeoP = getJson(`${SEO_API}/api/aeo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
    const geoP = getJson(`${SEO_API}/api/geo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
    const repP = getJson(`${NEXUS_API}/api/nexus/reputation-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: site }),
    }).catch(() => null);
    const sxoP = getJson(`${SEO_API}/api/sxo/${encodeURIComponent(domain)}?lang=${lang}`).catch(() => null);
    const [trust, legal, aeo, geo, sxo, rep] = await Promise.all([trustP, legalP, aeoP, geoP, sxoP, repP]);
    const none = tr("The check did not answer.", "La vérification n'a pas répondu.");

    const out: Dimension[] = [
      legal?.ok && legal.json?.success ? legalFrom(legal.json.data) : fail("legal", legal ? reason(legal) : none),
      trust?.ok && trust.json?.ok ? adsFrom(trust.json.report.adFindings, lang) : fail("ads", trust ? reason(trust) : none),
      trust?.ok && trust.json?.ok ? trustDimFrom(trust.json.report, lang) : fail("trust", trust ? reason(trust) : none),
      aeo?.ok || geo?.ok ? seoAiFrom(aeo?.json?.aeo, geo?.json?.geo) : fail("seo_ai", aeo ? reason(aeo) : none),
      sxo?.ok ? uxFrom(sxo.json?.sxo) : fail("ux", sxo ? reason(sxo) : none),
      rep?.ok && rep.json?.ok ? reputationDimFrom(rep.json.report, lang) : fail("reputation", rep ? reason(rep) : none),
    ];
    setDims(out);
    setNotYet(rep?.ok && Array.isArray(rep.json?.report?.notYet) ? rep.json.report.notYet : []);
    setTrustReport(trust?.ok && trust.json?.ok ? trust.json.report : null);
    setCheckedSite(site);
    if (out.every((d) => d.status !== "done")) setError(tr("No check could read this site.", "Aucune vérification n'a pu lire ce site."));
    setBusy(false);
  }

  const total = dims ? readinessScore(dims) : null;
  const plan = dims ? actionPlan(dims) : [];
  const label = (code: DimCode) => DIMENSIONS.find((d) => d.code === code)!.label[lang];

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title="NEXUS Readiness Score">
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "A full technical check of a site before it grows: legal compliance, advertising, trust, SEO and AI visibility, user experience and reputation. Each part comes from the NOXEL tool that already does it.",
            "Le contrôle technique complet d'un site avant sa croissance : conformité légale, publicité, confiance, visibilité SEO et IA, expérience et réputation. Chaque partie vient de l'outil NOXEL qui le fait déjà."
          )}
        </p>
        <form onSubmit={run} style={{ display: "grid", gap: 10 }}>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.exemple.ca" aria-label={tr("Website address", "Adresse du site")} style={inputStyle} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="radiogroup" aria-label={tr("Main market", "Marché principal")}>
            {READINESS_MARKETS.map((x) => (
              <Pill key={x.code} active={market === x.code} onClick={() => setMarket(x.code)}>
                {x.label[lang]}
              </Pill>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }} role="radiogroup" aria-label={tr("Sector (optional)", "Secteur (facultatif)")}>
            <span style={{ fontSize: 13, opacity: 0.7 }}>{tr("Sector (optional):", "Secteur (facultatif) :")}</span>
            {SECTORS.map((x) => (
              <Pill key={x.code} active={sector === x.code} onClick={() => setSector(sector === x.code ? "" : x.code)}>
                {x.label[lang]}
              </Pill>
            ))}
          </div>
          <div>
            <button
              type="submit"
              disabled={busy || !url.trim()}
              style={{ padding: "10px 18px", borderRadius: 10, border: "none", background: GREEN, color: "#0b0b0f", fontWeight: 700, cursor: busy ? "wait" : "pointer", opacity: busy || !url.trim() ? 0.6 : 1 }}
            >
              {busy ? tr("Checking the site (up to a minute)…", "Vérification du site (jusqu'à une minute)…") : tr("Run the full check", "Lancer le contrôle complet")}
            </button>
          </div>
        </form>
        {error && <p style={{ color: "#ff6b6b", margin: "10px 0 0" }}>{error}</p>}
      </Card>

      {dims && (
        <>
          <Card title={tr("Overall score", "Score global")}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 48, fontWeight: 800, color: color(total) }}>{total ?? "–"}</span>
              <span style={{ opacity: 0.7 }}>/ 100</span>
              <span style={{ opacity: 0.7, fontSize: 13 }}>
                {tr(
                  `Average of the ${dims.filter((d) => d.status === "done").length} parts measured.`,
                  `Moyenne des ${dims.filter((d) => d.status === "done").length} parties mesurées.`
                )}
              </span>
            </div>
            <div style={{ display: "grid", gap: 10, marginTop: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              {dims.map((d) => {
                const meta = DIMENSIONS.find((x) => x.code === d.code)!;
                return (
                  <div key={d.code} style={{ padding: 10, borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong style={{ fontSize: 14 }}>{meta.label[lang]}</strong>
                      <span style={{ fontWeight: 800, color: color(d.score) }}>{d.status === "done" ? d.score : d.status === "soon" ? tr("Soon", "À venir") : "–"}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)", marginTop: 6 }} aria-hidden>
                      <div style={{ width: `${d.score ?? 0}%`, height: "100%", borderRadius: 3, background: color(d.score) }} />
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.6, marginTop: 6 }}>{d.status === "error" ? d.error : meta.source[lang]}</div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card title={tr("Action plan", "Plan d'action")}>
            {plan.length === 0 ? (
              <p style={{ margin: 0, color: GREEN }}>{tr("Nothing urgent found in the parts measured.", "Rien d'urgent trouvé dans les parties mesurées.")}</p>
            ) : (
              <ol style={{ margin: 0, paddingInlineStart: 22, display: "grid", gap: 8, fontSize: 14 }}>
                {plan.map((a, i) => (
                  <li key={i}>
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: a.priority === 1 ? "#ff6b6b" : a.priority === 2 ? "#ffc83c" : "rgba(255,255,255,0.6)" }}>
                      {label(a.dim)}
                    </span>
                    <div style={{ opacity: 0.9 }}>{a.text}</div>
                  </li>
                ))}
              </ol>
            )}
            {notYet.length > 0 && (
              <p style={{ margin: "12px 0 0", fontSize: 13, opacity: 0.7 }}>
                {tr("Reputation, not checked yet: ", "Réputation, pas encore vérifié : ")}
                {notYet.map((n) => n[lang].toLowerCase()).join(", ")}.
              </p>
            )}
            <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.6 }}>
              {tr(
                "Technical check, not legal advice. Details for each part are in NOXEL SEO and in the Advertising standards and Trust tabs.",
                "Vérification technique, pas un avis juridique. Le détail de chaque partie est dans NOXEL SEO et dans les onglets Normes publicitaires et Confiance."
              )}
            </p>
          </Card>

          {trustReport?.elements && (() => {
            const el = trustReport.elements as Record<string, boolean>;
            const radar = radarFrom(el, trustReport.score ?? null, !!trustReport.isShop);
            const legalDim = dims.find((d) => d.code === "legal");
            const sec = sector ? sectorFrom(el, sector, !legalDim || legalDim.status !== "done" || (legalDim.score ?? 0) >= 80) : null;
            const proofs = proofPlan(el, sector || undefined);
            const openDossier = (download: boolean) => {
              const html = dossierHtml({
                site: checkedSite,
                date: new Date().toISOString().slice(0, 10),
                lang,
                score: total,
                dimensions: dims.map((d) => ({ label: label(d.code), score: d.status === "done" ? d.score : null })),
                found: trustReport.found ?? {},
                elements: el,
                actions: plan.map((a) => a.text),
              });
              const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
              if (download) {
                const a = document.createElement("a");
                a.href = url;
                a.download = `${tr("trust-file", "dossier-confiance")}-${(() => { try { return new URL(checkedSite).hostname; } catch { return "site"; } })()}.html`;
                a.click();
              } else {
                window.open(url, "_blank", "noopener");
              }
              setTimeout(() => URL.revokeObjectURL(url), 60_000);
            };
            return (
              <>
                <Card title={tr("Missing elements radar", "Radar des éléments manquants")}>
                  <p style={{ margin: "0 0 10px", fontWeight: 600 }}>{radar.message[lang]}</p>
                  {radar.missing.length > 0 && (
                    <ul style={{ margin: 0, paddingInlineStart: 20, display: "grid", gap: 6, fontSize: 14 }}>
                      {radar.missing.map((c) => (
                        <li key={c}>
                          <b>{ELEMENTS[c].label[lang]}</b>
                          <span style={{ opacity: 0.75 }}> : {ELEMENTS[c].why[lang]}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                {sec && (
                  <Card title={tr("Sector maturity", "Maturité selon le secteur")}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 32, fontWeight: 800, color: color(sec.maturity) }}>{sec.maturity} %</span>
                      <span style={{ opacity: 0.8 }}>{sec.message[lang]}</span>
                    </div>
                    {sec.missing.length > 0 && (
                      <p style={{ margin: "8px 0 0", fontSize: 14, opacity: 0.85 }}>
                        {tr("Usually expected and not spotted: ", "Attendu d'habitude et non repéré : ")}
                        {sec.missing.map((c) => ELEMENTS[c].label[lang].toLowerCase()).join(", ")}.
                      </p>
                    )}
                    <p style={{ margin: "8px 0 0", fontSize: 12, opacity: 0.6 }}>
                      {tr("Compared with the usual expectations of the sector, never with named competitors.", "Comparé aux attentes normales du secteur, jamais à des concurrents nommés.")}
                    </p>
                  </Card>
                )}

                <Card title={tr("Proof planner", "Planificateur de preuves")}>
                  <p style={{ margin: "0 0 10px", opacity: 0.8 }}>{tr("What would prove this business deserves trust?", "Qu'est-ce qui prouverait que cette entreprise mérite la confiance ?")}</p>
                  {proofs.length === 0 ? (
                    <p style={{ margin: 0, color: GREEN }}>{tr("The main proofs are already there.", "Les principales preuves sont déjà là.")}</p>
                  ) : (
                    <ol style={{ margin: 0, paddingInlineStart: 22, display: "grid", gap: 6, fontSize: 14 }}>
                      {proofs.map((p) => (
                        <li key={p.code}>
                          <b>{p.label[lang]}</b>
                          <span style={{ opacity: 0.75 }}> : {p.how[lang]}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </Card>

                <Card title={tr("Trust file", "Dossier de confiance")}>
                  <p style={{ margin: "0 0 10px", opacity: 0.8, fontSize: 14 }}>
                    {tr(
                      "One page that gathers the policies, proofs, contact pages and priority fixes, to show a client, a partner or an agency. It is made in your browser and kept nowhere.",
                      "Une page qui rassemble les politiques, les preuves, les pages de contact et les corrections prioritaires, à montrer à un client, un partenaire ou une agence. Elle est créée dans votre navigateur et gardée nulle part."
                    )}
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Pill active onClick={() => openDossier(false)}>{tr("Open to print (PDF)", "Ouvrir pour imprimer (PDF)")}</Pill>
                    <Pill onClick={() => openDossier(true)}>{tr("Download (.html)", "Télécharger (.html)")}</Pill>
                  </div>
                </Card>
              </>
            );
          })()}
        </>
      )}
    </div>
  );
}
