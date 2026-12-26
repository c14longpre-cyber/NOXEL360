/**
 * NOXEL NEXUS — onglet « Fêtes et congés » (idée 10 du doc NEXUS).
 * Jours fériés, journées soulignées et dates commerciales d'une région pour
 * une année, avec export .ics pour l'agenda. Calcul local (nexus-core/holidays.ts).
 */
import { useMemo, useState } from "react";
import { HOLIDAY_NOTICE, HOLIDAY_REGIONS, HOLIDAY_SOURCES, holidaysFor, holidaysToIcs, type HolidayKind } from "../../nexus-core/holidays";
import NexusMarketingCalendar from "./NexusMarketingCalendar";
import { detectSubdivision } from "../../region/subdivision";
import { useRegion } from "../../region/RegionStore";
import { useRegionFormat } from "../../region/useRegionFormat";
import { Card, GREEN, Pill, VIOLET, inputStyle, isFrench, tr } from "./ui";

const KIND_STYLE: Record<HolidayKind, { color: string; en: string; fr: string }> = {
  statutory: { color: GREEN, en: "Public holiday", fr: "Férié" },
  observance: { color: "rgba(255,255,255,0.65)", en: "Observed", fr: "Soulignée" },
  commercial: { color: VIOLET, en: "Sales date", fr: "Date commerciale" },
};

function defaultRegion(country: string): string {
  const sub = detectSubdivision(country);
  if (sub && HOLIDAY_REGIONS.some((r) => r.code === sub)) return sub;
  if (HOLIDAY_REGIONS.some((r) => r.code === country)) return country;
  return "CA-QC";
}

export default function NexusHolidaysPanel() {
  const { region } = useRegion();
  const fmt = useRegionFormat();
  const thisYear = new Date().getFullYear();
  const [code, setCode] = useState(() => defaultRegion(region));
  const [year, setYear] = useState(thisYear);
  const [show, setShow] = useState<Record<HolidayKind, boolean>>({ statutory: true, observance: true, commercial: true });
  const lang: "fr" | "en" = isFrench() ? "fr" : "en";

  const list = useMemo(() => holidaysFor(code, year).filter((h) => show[h.kind]), [code, year, show]);
  const today = new Date().toISOString().slice(0, 10);

  function downloadIcs() {
    const blob = new Blob([holidaysToIcs(code, year, lang)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexus-${code.toLowerCase()}-${year}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Holidays and key dates", "Fêtes, congés et dates clés")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Plan promotions, posts and opening hours around each region's holidays. Check your own obligations with your province's labour standards office.",
            "Planifiez promotions, publications et heures d'ouverture selon les congés de chaque région. Vérifiez vos obligations auprès de la CNESST ou du ministère du Travail de votre province."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select value={code} onChange={(e) => setCode(e.target.value)} style={{ ...inputStyle, appearance: "auto" }} aria-label={tr("Region", "Région")}>
            {HOLIDAY_REGIONS.map((r) => (
              <option key={r.code} value={r.code} style={{ color: "black" }}>
                {r.name[lang]}
              </option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ ...inputStyle, appearance: "auto" }} aria-label={tr("Year", "Année")}>
            {[thisYear - 1, thisYear, thisYear + 1, thisYear + 2].map((y) => (
              <option key={y} value={y} style={{ color: "black" }}>
                {y}
              </option>
            ))}
          </select>
          {(Object.keys(KIND_STYLE) as HolidayKind[]).map((k) => (
            <Pill key={k} active={show[k]} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))}>
              {KIND_STYLE[k][lang]}
            </Pill>
          ))}
          <Pill onClick={downloadIcs}>{tr("Download for my calendar (.ics)", "Télécharger pour mon agenda (.ics)")}</Pill>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.7, maxWidth: 780 }}>{HOLIDAY_NOTICE[lang]}</p>
        {HOLIDAY_SOURCES[code] && (
          <p style={{ margin: "6px 0 0", fontSize: 12, opacity: 0.7 }}>
            {tr("Official source: ", "Source officielle : ")}
            <a href={HOLIDAY_SOURCES[code].url} target="_blank" rel="noopener noreferrer" style={{ color: GREEN }}>
              {HOLIDAY_SOURCES[code].name[lang]}
            </a>
            {tr(" · checked on ", " · vérifiée le ")}
            {HOLIDAY_SOURCES[code].verified}
          </p>
        )}
      </Card>

      <Card>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
          {list.map((h) => {
            const past = h.date < today;
            return (
              <li
                key={h.date + h.name.en}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(140px, 180px) 1fr auto",
                  gap: 12,
                  alignItems: "center",
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  opacity: past ? 0.55 : 1,
                  fontSize: 14,
                }}
              >
                <span style={{ fontWeight: 600 }}>{fmt.formatDate(`${h.date}T12:00:00`)}</span>
                <span>
                  {h.name[lang]}
                  {h.note && <span style={{ display: "block", fontSize: 12, opacity: 0.65 }}>{h.note[lang]}</span>}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: KIND_STYLE[h.kind].color, textTransform: "uppercase" }}>
                  {KIND_STYLE[h.kind][lang]}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <NexusMarketingCalendar region={code} />
    </div>
  );
}
