/**
 * NOXEL NEXUS — onglet « Diagnostic international » (v2).
 * Le serveur NOXEL360 lit au plus 12 pages publiques du site (POST
 * /api/nexus/bilingual-check) et renvoie un rapport v2 : codes HTTP,
 * redirections, robots.txt, noindex, canonical, hreflang (HTML, en-tête
 * HTTP, sitemap), langue déclarée contre langue détectée, texte anglais
 * sur les pages françaises. Chaque problème a un niveau (Critique,
 * Important, Amélioration, Information), le pourquoi, la correction et un
 * exemple de code.
 *
 * Export (idée 1 de la v2) : JSON, résumé client à copier, lien de partage
 * temporaire et PDF. Le lien et le PDF passent par /nexus/rapport/, qui lit
 * le rapport dans l'ancre de l'adresse : rien n'est stocké sur le serveur.
 */
import { useMemo, useState } from "react";
import { Card, GREEN, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import VersionsMap from "./VersionsMap";
import { SHARE_DAYS, downloadJson, shareLink } from "./reportShare";
import MarketMatrix from "./MarketMatrix";
import { LAST_REPORT_KEY } from "./international";

type Text2 = { fr: string; en: string };
type Level = "critical" | "important" | "improvement" | "info";
type Issue = {
  level: Level;
  code: string;
  page?: string;
  problem: Text2;
  why: Text2;
  fix: Text2;
  example?: string;
  examples?: { kind: string; text: string }[];
};
type PageReport = {
  url: string;
  requested: string;
  status: number;
  redirects: number;
  htmlLang: string | null;
  contentLang: string;
  hreflang: { lang: string; href: string; source: "html" | "header" | "sitemap" }[];
  canonical: string | null;
  noindex: boolean;
  robotsBlocked: boolean;
  englishOnFrench: number;
  sectionsInOtherLanguage?: string[];
};
export type BilingualReport = {
  version: number;
  site: string;
  checkedAt: string;
  score: number;
  pages: PageReport[];
  issues: Issue[];
  summary: { frenchPages: number; englishPages: number; otherPages: number; byLevel: Record<Level, number> };
  hreflangSources: { html: boolean; header: boolean; sitemap: boolean };
  disclaimer: Text2;
};

const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";

const LEVELS: Level[] = ["critical", "important", "improvement", "info"];
const LEVEL: Record<Level, { color: string; en: string; fr: string }> = {
  critical: { color: "#ff6b6b", en: "Critical", fr: "Critique" },
  important: { color: "#ffc83c", en: "Important", fr: "Important" },
  improvement: { color: "#7cc4ff", en: "Improvement", fr: "Amélioration" },
  info: { color: "rgba(255,255,255,0.6)", en: "Information", fr: "Information" },
};

const KIND: Record<string, Text2> = {
  title: { fr: "titre de page", en: "page title" },
  description: { fr: "description", en: "description" },
  heading: { fr: "titre", en: "heading" },
  button: { fr: "bouton", en: "button" },
  link: { fr: "lien", en: "link" },
  label: { fr: "étiquette", en: "label" },
  field: { fr: "champ", en: "field" },
  paragraph: { fr: "texte", en: "text" },
  other: { fr: "image (texte alt)", en: "image (alt text)" },
};

const pick = (t: Text2) => (isFrench() ? t.fr : t.en);
const shortUrl = (u: string) => u.replace(/^https?:\/\//, "");

/** Liste complète des correctifs, pour un développeur. */
export function reportToText(report: BilingualReport): string {
  const lines = [`${tr("International check", "Diagnostic international")} — ${report.site} — ${report.score}/100`, ""];
  for (const issue of report.issues) {
    lines.push(`[${pick(LEVEL[issue.level])}] ${pick(issue.problem)}${issue.page ? ` (${issue.page})` : ""}`);
    lines.push(`  ${tr("Why", "Pourquoi")} : ${pick(issue.why)}`);
    lines.push(`  ${tr("Fix", "Correction")} : ${pick(issue.fix)}`);
    if (issue.example) lines.push(...issue.example.split("\n").map((l) => `    ${l}`));
    for (const ex of issue.examples ?? []) lines.push(`  • ${pick(KIND[ex.kind] ?? KIND.other)} : « ${ex.text} »`);
    lines.push("");
  }
  lines.push(pick(report.disclaimer));
  return lines.join("\n");
}

/** Résumé court en langage simple, à envoyer à un client. */
export function clientSummary(report: BilingualReport, clientName?: string): string {
  const by = report.summary.byLevel;
  const top = report.issues.filter((i) => i.level === "critical" || i.level === "important");
  const seen = new Set<string>();
  const points: string[] = [];
  for (const i of top) {
    if (seen.has(i.code)) continue;
    seen.add(i.code);
    points.push(`- ${pick(i.problem)}`);
    if (points.length >= 5) break;
  }
  const date = new Date(report.checkedAt).toLocaleDateString(isFrench() ? "fr-CA" : "en-CA");
  const head = clientName ? `${clientName} — ${shortUrl(report.site)}` : shortUrl(report.site);
  const lines = [
    tr(`International check of ${head} (${date})`, `Diagnostic international de ${head} (${date})`),
    tr(`Score: ${report.score}/100`, `Note : ${report.score}/100`),
    tr(
      `${report.pages.length} pages read: ${report.summary.frenchPages} in French, ${report.summary.englishPages} in English.`,
      `${report.pages.length} pages lues : ${report.summary.frenchPages} en français, ${report.summary.englishPages} en anglais.`
    ),
    tr(
      `To fix: ${by.critical} critical, ${by.important} important, ${by.improvement} improvements.`,
      `À corriger : ${by.critical} critiques, ${by.important} importants, ${by.improvement} améliorations.`
    ),
  ];
  if (points.length) lines.push("", tr("Main points:", "Points principaux :"), ...points);
  else lines.push("", tr("No critical or important problem found.", "Aucun problème critique ou important trouvé."));
  lines.push("", tr("Check made with NOXEL NEXUS.", "Analyse faite avec NOXEL NEXUS."));
  return lines.join("\n");
}

function CodeBlock({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <div style={{ position: "relative", marginTop: 8 }}>
      <pre
        style={{
          margin: 0,
          padding: "10px 12px",
          borderRadius: 10,
          background: "rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.08)",
          fontSize: 12,
          overflowX: "auto",
          whiteSpace: "pre",
        }}
      >
        <code>{code}</code>
      </pre>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(code).then(
            () => setDone(true),
            () => setDone(false)
          );
        }}
        style={{
          position: "absolute",
          top: 6,
          right: 6,
          fontSize: 11,
          padding: "3px 8px",
          borderRadius: 999,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(255,255,255,0.06)",
          color: "white",
          cursor: "pointer",
        }}
      >
        {done ? tr("Copied", "Copié") : tr("Copy", "Copier")}
      </button>
    </div>
  );
}

function pageFlags(p: PageReport): string {
  const f: string[] = [];
  if (p.status >= 400 || p.status === 0) f.push(p.status ? `HTTP ${p.status}` : tr("unreachable", "injoignable"));
  if (p.redirects)
    f.push(tr(`${p.redirects} redirect${p.redirects > 1 ? "s" : ""}`, `${p.redirects} redirection${p.redirects > 1 ? "s" : ""}`));
  if (p.noindex) f.push("noindex");
  if (p.robotsBlocked) f.push(tr("blocked by robots.txt", "bloquée par robots.txt"));
  if (p.englishOnFrench) f.push(tr(`${p.englishOnFrench} English texts`, `${p.englishOnFrench} textes anglais`));
  if (p.sectionsInOtherLanguage?.length) f.push(tr(`other language in: ${p.sectionsInOtherLanguage.join(", ")}`, `autre langue dans : ${p.sectionsInOtherLanguage.map((s) => SECTION_FR[s] ?? s).join(", ")}`));
  return f.join(" · ");
}

const SECTION_FR: Record<string, string> = { nav: "menu", header: "en-tête", footer: "pied de page", form: "formulaire", main: "texte principal" };

const th = { textAlign: "start" as const, padding: "4px 8px" };
const td = { padding: "6px 8px" };

export default function NexusBilingualPanel() {
  const [url, setUrl] = useState("");
  const [clientName, setClientName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<BilingualReport | null>(null);
  const [filter, setFilter] = useState<Level | "all">("all");
  const [notice, setNotice] = useState<string | null>(null);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    setReport(null);
    setNotice(null);
    setFilter("all");
    try {
      const res = await fetch(`${API_BASE}/api/nexus/bilingual-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        if (res.status === 429) setError(tr("Too many checks. Try again in a few minutes.", "Trop d'analyses. Réessayez dans quelques minutes."));
        else if (json?.error === "The site could not be reached")
          setError(tr("The site could not be reached. Check the address.", "Le site n'a pas répondu. Vérifiez l'adresse."));
        else setError(tr("This address cannot be checked.", "Cette adresse ne peut pas être analysée."));
        return;
      }
      setReport(json.report as BilingualReport);
      try {
        // Pour le simulateur : gardé dans l'onglet en cours seulement, jamais envoyé
        window.sessionStorage.setItem(LAST_REPORT_KEY, JSON.stringify(json.report));
      } catch {
        /* stockage indisponible */
      }
    } catch {
      setError(tr("The check could not run. Try again later.", "L'analyse n'a pas pu se faire. Réessayez plus tard."));
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice(tr("Copy failed. Your browser blocked it.", "La copie n'a pas marché : votre navigateur l'a bloquée."));
    }
  }

  async function share(print: boolean) {
    if (!report) return;
    if (typeof CompressionStream === "undefined") {
      setNotice(tr("This browser is too old to make a share link.", "Ce navigateur est trop ancien pour créer un lien de partage."));
      return;
    }
    const client = clientName.trim() ? { name: clientName.trim() } : {};
    const link = await shareLink(report, isFrench() ? "fr" : "en", client, print);
    if (print) {
      window.open(link, "_blank", "noopener");
      setNotice(
        tr(
          "The printable report opened in a new tab. Choose “Save as PDF”.",
          "Le rapport imprimable s'est ouvert dans un nouvel onglet. Choisissez « Enregistrer en PDF »."
        )
      );
    } else {
      await copyText(
        link,
        tr(
          `Share link copied. It works for ${SHARE_DAYS} days and nothing is stored on our servers.`,
          `Lien de partage copié. Il marche ${SHARE_DAYS} jours et rien n'est gardé sur nos serveurs.`
        )
      );
    }
  }

  const shown = useMemo(() => (report ? report.issues.filter((i) => filter === "all" || i.level === filter) : []), [report, filter]);

  const scoreColor = report ? (report.score >= 80 ? GREEN : report.score >= 50 ? "#ffc83c" : "#ff6b6b") : GREEN;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("International site check", "Diagnostic international du site")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 780 }}>
          {tr(
            "Enter a website. NEXUS reads up to 12 public pages and checks HTTP codes, redirects, robots.txt, noindex, canonical and hreflang (in the HTML, the HTTP header and the sitemap), the declared language against the real one, and English text left on French pages.",
            "Entrez l'adresse d'un site. NEXUS lit jusqu'à 12 pages publiques et vérifie les codes HTTP, les redirections, robots.txt, noindex, canonical et hreflang (dans le HTML, l'en-tête HTTP et le sitemap), la langue déclarée contre la vraie langue, et le texte resté en anglais sur les pages françaises."
          )}
        </p>
        <form onSubmit={run} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={tr("example.com", "exemple.ca")}
            aria-label={tr("Website address", "Adresse du site")}
            style={{ ...inputStyle, flex: "1 1 260px" }}
          />
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={tr("Client name (optional)", "Nom du client (facultatif)")}
            aria-label={tr("Client name", "Nom du client")}
            maxLength={80}
            style={{ ...inputStyle, flex: "1 1 200px" }}
          />
          <Pill active onClick={() => void run()}>
            {busy ? tr("Checking…", "Analyse en cours…") : tr("Check the site", "Analyser le site")}
          </Pill>
        </form>
        {error && <p style={{ color: "#ff6b6b", margin: "12px 0 0", fontSize: 14 }}>{error}</p>}
      </Card>

      {report && (
        <>
          <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
            <Card title={tr("Result", "Résultat")}>
              <div style={{ fontSize: 44, fontWeight: 800, color: scoreColor }}>{report.score}/100</div>
              <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
                <Row label={tr("French pages", "Pages en français")} value={report.summary.frenchPages} />
                <Row label={tr("English pages", "Pages en anglais")} value={report.summary.englishPages} />
                {LEVELS.map((l) => (
                  <Row key={l} label={<span style={{ color: LEVEL[l].color }}>{pick(LEVEL[l])}</span>} value={report.summary.byLevel[l]} />
                ))}
              </div>
            </Card>
            <Card title={tr("Export", "Exporter")}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <Pill onClick={() => void share(true)}>PDF</Pill>
                <Pill onClick={() => downloadJson(report, report.site)}>JSON</Pill>
                <Pill
                  onClick={() =>
                    void copyText(clientSummary(report, clientName.trim() || undefined), tr("Client summary copied.", "Résumé client copié."))
                  }
                >
                  {tr("Copy client summary", "Copier le résumé client")}
                </Pill>
                <Pill onClick={() => void copyText(reportToText(report), tr("Fix list copied.", "Liste de correctifs copiée."))}>
                  {tr("Copy fix list", "Copier les correctifs")}
                </Pill>
                <Pill onClick={() => void share(false)}>{tr("Share link", "Lien de partage")}</Pill>
              </div>
              <p style={{ margin: "10px 0 0", fontSize: 12, opacity: 0.6 }}>
                {tr(
                  `The share link holds the report itself and expires after ${SHARE_DAYS} days. Nothing is saved on our servers.`,
                  `Le lien de partage contient le rapport lui-même et expire après ${SHARE_DAYS} jours. Rien n'est gardé sur nos serveurs.`
                )}
              </p>
              {notice && <p style={{ margin: "8px 0 0", fontSize: 13, color: GREEN }}>{notice}</p>}
            </Card>
          </div>

          <MarketMatrix report={report} />

          <Card title={tr("Fixes, most urgent first", "Correctifs, du plus urgent au moins urgent")}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              <Pill active={filter === "all"} onClick={() => setFilter("all")}>
                {tr("All", "Tous")} ({report.issues.length})
              </Pill>
              {LEVELS.map((l) => (
                <Pill key={l} active={filter === l} onClick={() => setFilter(l)}>
                  {pick(LEVEL[l])} ({report.summary.byLevel[l]})
                </Pill>
              ))}
            </div>
            {shown.length === 0 && <p style={{ margin: 0 }}>{tr("No problem at this level.", "Aucun problème à ce niveau.")}</p>}
            <ol style={{ margin: 0, paddingInlineStart: 20, display: "grid", gap: 16 }}>
              {shown.map((issue, i) => (
                <li key={`${issue.code}-${issue.page ?? ""}-${i}`}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: LEVEL[issue.level].color,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {pick(LEVEL[issue.level])}
                  </span>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>{pick(issue.problem)}</div>
                  {issue.page && <div style={{ fontSize: 12, opacity: 0.6, wordBreak: "break-all" }}>{issue.page}</div>}
                  <div style={{ fontSize: 14, opacity: 0.85, marginTop: 6 }}>
                    <b>{tr("Why: ", "Pourquoi : ")}</b>
                    {pick(issue.why)}
                  </div>
                  <div style={{ fontSize: 14, opacity: 0.85, marginTop: 4 }}>
                    <b>{tr("Fix: ", "Correction : ")}</b>
                    {pick(issue.fix)}
                  </div>
                  {issue.example && <CodeBlock code={issue.example} />}
                  {issue.examples && issue.examples.length > 0 && (
                    <ul style={{ margin: "6px 0 0", paddingInlineStart: 18, fontSize: 13, opacity: 0.85 }}>
                      {issue.examples.map((ex, j) => (
                        <li key={j}>
                          <span style={{ opacity: 0.6 }}>{pick(KIND[ex.kind] ?? KIND.other)} :</span> « {ex.text} »
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </Card>

          <Card title={tr("Pages read", "Pages lues")}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ opacity: 0.6 }}>
                    <th style={th}>{tr("Page", "Page")}</th>
                    <th style={th}>{tr("Declared", "Déclarée")}</th>
                    <th style={th}>{tr("Detected", "Détectée")}</th>
                    <th style={th}>hreflang</th>
                    <th style={th}>{tr("Notes", "Remarques")}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.pages.map((p) => (
                    <tr key={p.requested} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      <td style={{ ...td, wordBreak: "break-all" }}>
                        {shortUrl(p.url)}
                        {p.canonical && p.canonical !== p.url && (
                          <div style={{ fontSize: 11, opacity: 0.6 }}>canonical → {shortUrl(p.canonical)}</div>
                        )}
                      </td>
                      <td style={td}>{p.htmlLang ?? "—"}</td>
                      <td style={td}>{p.contentLang === "fr" ? "FR" : p.contentLang === "en" ? "EN" : "?"}</td>
                      <td style={td}>{p.hreflang.length ? Array.from(new Set(p.hreflang.map((h) => h.lang))).join(", ") : "—"}</td>
                      <td style={{ ...td, opacity: 0.8 }}>{pageFlags(p) || "OK"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.6 }}>
              {tr("hreflang found in: ", "hreflang trouvé dans : ")}
              {[
                report.hreflangSources.html && "HTML",
                report.hreflangSources.header && tr("HTTP header", "en-tête HTTP"),
                report.hreflangSources.sitemap && "sitemap",
              ]
                .filter(Boolean)
                .join(", ") || tr("nowhere", "nulle part")}
              . {pick(report.disclaimer)}
            </p>
          </Card>
          <VersionsMap pages={report.pages} />
        </>
      )}
    </div>
  );
}
