/** Liste des alertes du vérificateur d'annonce (onglet Normes publicitaires et contenu régionalisé). */
import type { AdFinding } from "../../nexus-core/adCheck";
import { adRegion } from "../../nexus-core/adRules";
import { GREEN, isFrench, tr } from "./ui";

const COLOR = { high: "#ff6b6b", medium: "#ffc83c", low: "rgba(255,255,255,0.7)" } as const;

export default function AdFindings({ findings, compact }: { findings: AdFinding[]; compact?: boolean }) {
  const lang = isFrench() ? "fr" : "en";
  return (
    <ul style={{ margin: 0, paddingInlineStart: 18, display: "grid", gap: compact ? 4 : 8, fontSize: compact ? 13 : 14 }}>
      {findings.map((f, i) => (
        <li key={`${f.region}-${f.code}-${i}`} style={{ color: COLOR[f.level] }}>
          <b>{adRegion(f.region)?.name[lang] ?? f.region} : </b>
          {f.message[lang]}
          {f.matches.length > 0 && <span style={{ opacity: 0.8 }}> ({f.matches.join(", ")})</span>}
          {!compact && f.rule && (
            <>
              {" "}
              <a href={f.rule.source.url} target="_blank" rel="noopener noreferrer" style={{ color: GREEN, fontSize: 12 }}>
                {tr("Source", "Source")}
              </a>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
