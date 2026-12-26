/**
 * NOXEL NEXUS — onglet « Marchés » (idée 9 du doc NEXUS).
 * Le client choisit ses marchés ; NEXUS donne la langue, le ton, le
 * vocabulaire, les formats et les règles à connaître, et exporte un profil
 * JSON pour le plan de 30 jours de NOXEL MARKETING. Choix gardé dans le
 * navigateur (noxel.nexus.markets).
 */
import { useEffect, useState } from "react";
import { MARKETS, MARKET_COMPLIANCE, exportMarketProfile } from "../../nexus-core/markets";
import { Card, GREEN, Pill, Row, isFrench, tr } from "./ui";

const RISK = { high: { color: "#ff6b6b", fr: "Risque élevé", en: "High risk" }, medium: { color: "#ffc83c", fr: "Risque moyen", en: "Medium risk" }, low: { color: "rgba(255,255,255,0.6)", fr: "Risque faible", en: "Low risk" } };

const STORAGE_KEY = "noxel.nexus.markets";

function loadMarkets(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) return parsed.filter((c) => MARKETS.some((m) => m.code === c));
  } catch {
    /* rien de gardé */
  }
  return ["CA-QC"];
}

export default function NexusMarketsPanel() {
  const [selected, setSelected] = useState<string[]>(loadMarkets);
  const [copied, setCopied] = useState(false);
  const lang: "fr" | "en" = isFrench() ? "fr" : "en";

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      /* stockage indisponible */
    }
    setCopied(false);
  }, [selected]);

  const toggle = (code: string) =>
    setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));

  async function copyProfile() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(exportMarketProfile(selected, lang), null, 2));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const chosen = MARKETS.filter((m) => selected.includes(m.code));

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Your markets", "Vos marchés")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Pick where you sell. NEXUS gives the language, tone, words and formats to use in each market. These are writing tips, not legal advice.",
            "Choisissez où vous vendez. NEXUS donne la langue, le ton, les mots et les formats à utiliser dans chaque marché. Ce sont des conseils de rédaction, pas un avis juridique."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {MARKETS.map((m) => (
            <Pill key={m.code} active={selected.includes(m.code)} onClick={() => toggle(m.code)}>
              {m.name[lang]}
            </Pill>
          ))}
        </div>
        {chosen.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <Pill onClick={copyProfile}>
              {copied ? tr("Copied", "Copié") : tr("Copy the profile for NOXEL MARKETING", "Copier le profil pour NOXEL MARKETING")}
            </Pill>
          </div>
        )}
      </Card>

      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        {chosen.map((m) => (
          <Card key={m.code} title={m.name[lang]}>
            <div style={{ display: "grid", gap: 6 }}>
              <Row label={tr("Languages", "Langues")} value={m.languages.map((l) => l.toUpperCase()).join(" · ")} />
              <Row label={tr("Locale", "Locale")} value={m.locale} />
              <Row label={tr("Date", "Date")} value={m.formats.date} />
              <Row label={tr("Time", "Heure")} value={m.formats.time} />
              <Row label={tr("Price", "Prix")} value={m.formats.price} />
              <Row label={tr("Phone", "Téléphone")} value={m.formats.phone} />
              <Row label={tr("Postal code", "Code postal")} value={m.formats.postalCode} />
            </div>
            <h3 style={{ fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }}>{tr("Tone", "Ton")}</h3>
            <p style={{ margin: 0, fontSize: 14, opacity: 0.85 }}>{m.tone[lang]}</p>
            <h3 style={{ fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }}>{tr("Words to use", "Mots à utiliser")}</h3>
            <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }}>
              {m.vocabulary.map((v, i) => (
                <li key={i}>{v[lang]}</li>
              ))}
            </ul>
            <h3 style={{ fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }}>{tr("Rules to know", "Règles à connaître")}</h3>
            <ul style={{ margin: 0, paddingInlineStart: 18, fontSize: 14, opacity: 0.85 }}>
              {m.legal.map((v, i) => (
                <li key={i}>{v[lang]}</li>
              ))}
            </ul>
            {(MARKET_COMPLIANCE[m.code] ?? []).length > 0 && (
              <>
                <h3 style={{ fontSize: 13, margin: "14px 0 6px", opacity: 0.8 }}>{tr("Compliance, with sources", "Conformité, avec sources")}</h3>
                <div style={{ display: "grid", gap: 8 }}>
                  {MARKET_COMPLIANCE[m.code].map((c) => (
                    <div key={c.topic.en} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.08)", fontSize: 13 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <strong>{c.topic[lang]}</strong>
                        <span style={{ fontSize: 11, fontWeight: 700, color: RISK[c.risk].color, textTransform: "uppercase" }}>{RISK[c.risk][lang]}</span>
                      </div>
                      <div style={{ opacity: 0.85, marginTop: 4 }}>
                        <b>{tr("Technical check: ", "Vérification technique : ")}</b>
                        {c.technical[lang]}
                      </div>
                      <div style={{ opacity: 0.85, marginTop: 2 }}>
                        <b>{tr("A person must check: ", "À faire vérifier par une personne : ")}</b>
                        {c.human[lang]}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>
                        <a href={c.source.url} target="_blank" rel="noopener noreferrer" style={{ color: GREEN }}>{c.source.name}</a>
                        {tr(" · source viewed on ", " · source consultée le ")}
                        {c.checked}
                      </div>
                    </div>
                  ))}
                </div>
                <p style={{ margin: "8px 0 0", fontSize: 12, opacity: 0.6 }}>
                  {tr("Technical check, not legal advice.", "Vérification technique, pas un conseil juridique.")}
                </p>
              </>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
