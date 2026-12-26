/**
 * NOXEL NEXUS — onglet « Normes publicitaires » (v3) : une fiche par région, chaque
 * règle avec sa source, sa date et son niveau de confiance, et un vérificateur d'annonce.
 * Tout se fait dans le navigateur : le texte de l'annonce n'est envoyé nulle part.
 */
import { useMemo, useState } from "react";
import { AD_NOTICE, AD_REGIONS } from "../../nexus-core/adRules";
import { checkAd } from "../../nexus-core/adCheck";
import { Card, GREEN, Pill, inputStyle, isFrench, tr } from "./ui";
import AdFindings from "./AdFindings";

const RISK = { high: "#ff6b6b", medium: "#ffc83c", low: "rgba(255,255,255,0.6)" } as const;

export default function NexusAdRulesPanel() {
  const lang = isFrench() ? "fr" : "en";
  const [regions, setRegions] = useState<string[]>(["CA-QC", "CA"]);
  const [text, setText] = useState("");
  const [paid, setPaid] = useState(false);
  const [children, setChildren] = useState(false);
  const [retouched, setRetouched] = useState(false);
  const findings = useMemo(() => (text.trim() ? checkAd(text, regions, { paid, children, retouched }) : null), [text, regions, paid, children, retouched]);
  const toggle = (c: string) => setRegions((r) => (r.includes(c) ? r.filter((x) => x !== c) : [...r, c]));

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Advertising standards", "Normes publicitaires")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>{AD_NOTICE[lang]}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {AD_REGIONS.map((r) => (
            <Pill key={r.code} active={regions.includes(r.code)} onClick={() => toggle(r.code)}>
              {r.name[lang]}
            </Pill>
          ))}
        </div>
      </Card>

      <Card title={tr("Check an ad", "Vérifier une annonce")}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          rows={5}
          placeholder={tr("Paste the text of an ad or a post", "Collez le texte d'une publicité ou d'une publication")}
          aria-label={tr("Ad text", "Texte de l'annonce")}
          style={{ ...inputStyle, width: "100%", resize: "vertical", fontFamily: "inherit" }}
        />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          <Pill active={paid} onClick={() => setPaid(!paid)}>{tr("Paid or influencer content", "Contenu payé ou avec un influenceur")}</Pill>
          <Pill active={children} onClick={() => setChildren(!children)}>{tr("Aimed at children", "Vise des enfants")}</Pill>
          <Pill active={retouched} onClick={() => setRetouched(!retouched)}>{tr("Edited or AI face or body", "Visage ou silhouette retouchés ou créés par IA")}</Pill>
        </div>
        {findings && (
          <div style={{ marginTop: 14 }}>
            {findings.length === 0 ? (
              <p style={{ margin: 0, color: GREEN }}>{tr("No risk spotted for these regions. Words only: read the rules below.", "Aucun risque repéré pour ces régions. Ce sont des mots repérés : lisez les règles ci-dessous.")}</p>
            ) : (
              <AdFindings findings={findings} />
            )}
          </div>
        )}
        <p style={{ margin: "10px 0 0", fontSize: 12, opacity: 0.6 }}>{tr("The text stays in your browser.", "Le texte reste dans votre navigateur.")}</p>
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}>
        {AD_REGIONS.filter((r) => regions.includes(r.code)).map((r) => (
          <Card key={r.code} title={r.name[lang]}>
            <div style={{ display: "grid", gap: 10 }}>
              {r.rules.map((x) => (
                <div key={x.id} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", fontSize: 13 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <strong>{x.topic[lang]}</strong>
                    <span style={{ fontSize: 11, fontWeight: 700, color: RISK[x.risk], textTransform: "uppercase" }}>
                      {x.risk === "high" ? tr("High risk", "Risque élevé") : x.risk === "medium" ? tr("Medium risk", "Risque moyen") : tr("Low risk", "Risque faible")}
                    </span>
                  </div>
                  <div style={{ opacity: 0.85, marginTop: 4 }}>{x.rule[lang]}</div>
                  {x.correction && (
                    <div style={{ marginTop: 4, color: "#ffc83c" }}>
                      <b>{tr("Often misread: ", "Souvent mal résumé : ")}</b>
                      {x.correction[lang]}
                    </div>
                  )}
                  <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>
                    <a href={x.source.url} target="_blank" rel="noopener noreferrer" style={{ color: GREEN }}>{x.source.name}</a>
                    {tr(" · viewed ", " · consultée le ")}
                    {x.checked}
                    {" · "}
                    {x.confidence === "official" ? tr("official source", "source officielle") : tr("secondary source, to confirm", "source secondaire, à confirmer")}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
