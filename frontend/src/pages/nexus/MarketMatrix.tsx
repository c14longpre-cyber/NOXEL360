/**
 * NOXEL NEXUS — matrice des marchés et résultat « NEXUS Ready » (idées 2 et 15 de la v3),
 * calculés à partir du rapport du diagnostic (international.ts). Montrée sous le résultat.
 */
import { Card, GREEN, isFrench, tr } from "./ui";
import { marketMatrix, readinessSentence, type Readiness, type ReportLike } from "./international";

const READY: Record<Readiness, { color: string; fr: string; en: string }> = {
  ready: { color: GREEN, fr: "Prêt", en: "Ready" },
  partial: { color: "#ffc83c", fr: "Partiellement prêt", en: "Partly ready" },
  not_ready: { color: "#ff6b6b", fr: "Pas prêt", en: "Not ready" },
};

const AVAIL = { yes: { fr: "Oui", en: "Yes" }, partial: { fr: "Partielle", en: "Partial" }, no: { fr: "Non", en: "No" } };

const th = { textAlign: "start" as const, padding: "4px 8px", fontWeight: 600 };
const td = { padding: "6px 8px", verticalAlign: "top" as const };

export default function MarketMatrix({ report }: { report: ReportLike }) {
  const lang = isFrench() ? "fr" : "en";
  const rows = marketMatrix(report, lang);
  return (
    <Card title={tr("Where your site is ready to sell", "Où votre site est prêt à vendre")}>
      <p style={{ margin: "0 0 12px", fontWeight: 600 }}>{readinessSentence(rows, lang)}</p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ opacity: 0.6 }}>
              <th style={th}>{tr("Market", "Marché")}</th>
              <th style={th}>{tr("Languages", "Langues")}</th>
              <th style={th}>{tr("Currency", "Devise")}</th>
              <th style={th}>{tr("Version available", "Version disponible")}</th>
              <th style={th}>{tr("Problems", "Problèmes")}</th>
              <th style={th}>NEXUS Ready</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <td style={td}>{r.name}</td>
                <td style={td}>{r.languages.join(" / ")}</td>
                <td style={td}>{r.currency}</td>
                <td style={td}>
                  {AVAIL[r.available][lang]}
                  {r.missing.length > 0 && <div style={{ fontSize: 11, opacity: 0.65 }}>{r.missing.join(" · ")}</div>}
                </td>
                <td style={td}>{r.problems}</td>
                <td style={{ ...td, color: READY[r.ready].color, fontWeight: 700 }}>{READY[r.ready][lang]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: "10px 0 0", fontSize: 12, opacity: 0.6 }}>
        {tr(
          "A version counts when pages in the market's language exist and carry a matching hreflang or lang tag. Problems = critical and important ones on those pages or on the whole site.",
          "Une version compte quand des pages dans la langue du marché existent et portent une balise hreflang ou lang qui lui correspond. Problèmes = critiques et importants sur ces pages ou sur tout le site."
        )}
      </p>
    </Card>
  );
}
