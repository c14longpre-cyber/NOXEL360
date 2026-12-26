/**
 * NOXEL NEXUS — onglet « Site bilingue » (idées 7 et 8 du doc NEXUS).
 * Le serveur NOXEL360 lit au plus 12 pages publiques du site (POST
 * /api/nexus/bilingual-check) et renvoie : balises lang / hreflang,
 * pages sans leur version dans l'autre langue, texte resté en anglais sur
 * les pages françaises, avec les correctifs.
 */
import { useState } from "react";
import { Card, GREEN, Pill, Row, inputStyle, isFrench, tr } from "./ui";

type Text2 = { fr: string; en: string };
type Issue = {
  severity: "high" | "medium" | "low";
  code: string;
  page?: string;
  message: Text2;
  fix: Text2;
  examples?: { kind: string; text: string }[];
};
type Report = {
  site: string;
  checkedAt: string;
  score: number;
  pages: { url: string; status: number; htmlLang: string | null; contentLang: string; englishOnFrench: number }[];
  issues: Issue[];
  summary: { frenchPages: number; englishPages: number; otherPages: number };
  disclaimer: Text2;
};

const API_BASE = import.meta.env.VITE_API_URL || "https://api.noxel360.com";

const SEVERITY: Record<Issue["severity"], { color: string; en: string; fr: string }> = {
  high: { color: "#ff6b6b", en: "Fix first", fr: "À corriger d'abord" },
  medium: { color: "#ffc83c", en: "Important", fr: "Important" },
  low: { color: "rgba(255,255,255,0.6)", en: "Nice to have", fr: "Bonus" },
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

export function reportToText(report: Report): string {
  const lines = [
    `${tr("Bilingual check", "Vérification bilingue")} — ${report.site} — ${report.score}/100`,
    "",
  ];
  for (const issue of report.issues) {
    lines.push(`[${pick(SEVERITY[issue.severity])}] ${pick(issue.message)}${issue.page ? ` (${issue.page})` : ""}`);
    lines.push(`  → ${pick(issue.fix)}`);
    for (const ex of issue.examples ?? []) lines.push(`  • ${pick(KIND[ex.kind] ?? KIND.other)} : « ${ex.text} »`);
  }
  lines.push("", pick(report.disclaimer));
  return lines.join("\n");
}

export default function NexusBilingualPanel() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [copied, setCopied] = useState(false);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    setReport(null);
    setCopied(false);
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
      setReport(json.report as Report);
    } catch {
      setError(tr("The check could not run. Try again later.", "L'analyse n'a pas pu se faire. Réessayez plus tard."));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(reportToText(report));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const scoreColor = report ? (report.score >= 80 ? GREEN : report.score >= 50 ? "#ffc83c" : "#ff6b6b") : GREEN;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Bilingual site checker", "Vérificateur de site bilingue")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Enter a website. NEXUS reads up to 12 public pages and finds missing lang and hreflang tags, pages without their French or English version, and English text left on French pages (buttons, links, forms).",
            "Entrez l'adresse d'un site. NEXUS lit jusqu'à 12 pages publiques et repère les balises lang et hreflang manquantes, les pages sans leur version française ou anglaise, et le texte resté en anglais sur les pages françaises (boutons, liens, formulaires)."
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
            style={{ ...inputStyle, flex: "1 1 280px" }}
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
                <Row label={tr("Problems found", "Problèmes trouvés")} value={report.issues.length} />
              </div>
              <div style={{ marginTop: 12 }}>
                <Pill onClick={copy}>{copied ? tr("Copied", "Copié") : tr("Copy the fix list", "Copier la liste de correctifs")}</Pill>
              </div>
            </Card>
            <Card title={tr("Pages read", "Pages lues")}>
              <div style={{ display: "grid", gap: 6, maxHeight: 260, overflowY: "auto" }}>
                {report.pages.map((p) => (
                  <Row
                    key={p.url}
                    label={<span style={{ wordBreak: "break-all" }}>{p.url.replace(/^https?:\/\//, "")}</span>}
                    value={`${p.contentLang === "fr" ? "FR" : p.contentLang === "en" ? "EN" : "?"}${p.status >= 400 ? ` · ${p.status}` : ""}`}
                  />
                ))}
              </div>
            </Card>
          </div>

          <Card title={tr("Fixes", "Correctifs")}>
            {report.issues.length === 0 && (
              <p style={{ margin: 0 }}>{tr("No problem found on the pages read.", "Aucun problème trouvé sur les pages lues.")}</p>
            )}
            <ol style={{ margin: 0, paddingInlineStart: 20, display: "grid", gap: 12 }}>
              {report.issues.map((issue, i) => (
                <li key={i}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: SEVERITY[issue.severity].color,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {pick(SEVERITY[issue.severity])}
                  </span>
                  <div style={{ fontWeight: 600, marginTop: 2 }}>{pick(issue.message)}</div>
                  {issue.page && <div style={{ fontSize: 12, opacity: 0.6, wordBreak: "break-all" }}>{issue.page}</div>}
                  <div style={{ fontSize: 14, opacity: 0.85, marginTop: 4 }}>→ {pick(issue.fix)}</div>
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
            <p style={{ margin: "16px 0 0", fontSize: 12, opacity: 0.6 }}>{pick(report.disclaimer)}</p>
          </Card>
        </>
      )}
    </div>
  );
}
