/**
 * NOXEL NEXUS — calendrier marketing par marché (idée 9 de la v3), sous « Fêtes et congés ».
 * 90 prochains jours : dates à éviter, campagnes avec les jours où publier, journées culturelles,
 * différences entre les régions choisies ; export CSV ou JSON. NOXEL MARKETING lit déjà ces
 * fêtes par le service NEXUS pour écrire ses plans de 30 jours.
 */
import { useMemo, useState } from "react";
import { HOLIDAY_REGIONS } from "../../nexus-core/holidays";
import { Card, GREEN, Pill, VIOLET, isFrench, tr } from "./ui";
import { calendarCsv, marketDifferences, marketingCalendar, roleName, type Role } from "./marketingCalendar";

const ROLE_COLOR: Record<Role, string> = { avoid: "#ff6b6b", campaign: VIOLET, cultural: "rgba(255,255,255,0.65)" };
const KIND_SHORT = { statutory: { fr: "Férié", en: "Holiday" }, observance: { fr: "Soulignée", en: "Observed" }, commercial: { fr: "Commerciale", en: "Sales" } };

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function NexusMarketingCalendar({ region }: { region: string }) {
  const lang = isFrench() ? "fr" : "en";
  const [compare, setCompare] = useState<string[]>([]);
  const from = new Date().toISOString().slice(0, 10);
  const to = new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10);
  const items = useMemo(() => marketingCalendar(region, from, to), [region, from, to]);
  const regions = [region, ...compare.filter((c) => c !== region)];
  const diffs = useMemo(() => (regions.length > 1 ? marketDifferences(regions, from, to) : []), [regions.join(), from, to]);
  const name = (c: string) => HOLIDAY_REGIONS.find((r) => r.code === c)?.name[lang] ?? c;
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA", { month: "short", day: "numeric" });

  return (
    <Card title={tr("Marketing calendar, next 90 days", "Calendrier marketing, 90 prochains jours")}>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        {items.map((i) => (
          <li key={i.date + i.name.en} style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)" }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
              <strong>{fmt(i.date)}</strong>
              <span>{i.name[lang]}</span>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: ROLE_COLOR[i.role] }}>{roleName(i.role, lang)}</span>
            </div>
            <div style={{ fontSize: 13, opacity: 0.85, marginTop: 4 }}>{i.idea[lang]}</div>
            <div style={{ fontSize: 12, opacity: 0.6, marginTop: 2 }}>
              {tr("Publish on: ", "Publier le : ")}
              {i.publishOn.map(fmt).join(" · ")}
            </div>
          </li>
        ))}
        {!items.length && <li>{tr("No key date in the next 90 days.", "Aucune date clé dans les 90 prochains jours.")}</li>}
      </ul>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <Pill onClick={() => download(`nexus-calendrier-${region.toLowerCase()}.csv`, calendarCsv(items, lang), "text/csv;charset=utf-8")}>CSV</Pill>
        <Pill onClick={() => download(`nexus-calendrier-${region.toLowerCase()}.json`, JSON.stringify({ source: "NOXEL NEXUS", region, from, to, items }, null, 2), "application/json")}>JSON</Pill>
      </div>

      <h3 style={{ fontSize: 14, margin: "18px 0 8px" }}>{tr("Compare with other markets", "Comparer avec d'autres marchés")}</h3>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {HOLIDAY_REGIONS.filter((r) => r.code !== region).map((r) => (
          <Pill key={r.code} active={compare.includes(r.code)} onClick={() => setCompare((s) => (s.includes(r.code) ? s.filter((x) => x !== r.code) : [...s, r.code]))}>
            {r.name[lang]}
          </Pill>
        ))}
      </div>
      {regions.length > 1 && (
        <div style={{ overflowX: "auto", marginTop: 10 }}>
          {diffs.length ? (
            <table style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
              <thead>
                <tr style={{ opacity: 0.6 }}>
                  <th style={{ textAlign: "start", padding: "4px 8px" }}>{tr("Date", "Date")}</th>
                  <th style={{ textAlign: "start", padding: "4px 8px" }}>{tr("Day", "Jour")}</th>
                  {regions.map((r) => (
                    <th key={r} style={{ textAlign: "start", padding: "4px 8px" }}>{name(r)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {diffs.map((d) => (
                  <tr key={d.date + d.name.en} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                    <td style={{ padding: "6px 8px" }}>{fmt(d.date)}</td>
                    <td style={{ padding: "6px 8px" }}>{d.name[lang]}</td>
                    {regions.map((r) => (
                      <td key={r} style={{ padding: "6px 8px", color: d.byRegion[r] === "statutory" ? GREEN : undefined, opacity: d.byRegion[r] ? 1 : 0.4 }}>
                        {d.byRegion[r] ? KIND_SHORT[d.byRegion[r]!][lang] : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ margin: 0, fontSize: 13 }}>{tr("Same key dates in these markets over the next 90 days.", "Mêmes dates clés dans ces marchés pour les 90 prochains jours.")}</p>
          )}
        </div>
      )}
    </Card>
  );
}
