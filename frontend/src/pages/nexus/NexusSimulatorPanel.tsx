/**
 * NOXEL NEXUS — onglet « Simulateur de visiteur » (idée 1 de la v3).
 * On choisit un marché, la langue du navigateur, l'appareil et le fuseau ; NEXUS montre ce que
 * ce visiteur verrait : langue proposée par lang.js, formats de date et de prix, devise,
 * téléphone, code postal, sens d'écriture. La partie langue vient du dernier diagnostic de
 * l'onglet (sessionStorage) ; rien n'est chargé depuis un autre pays (aucun proxy, rien de payant).
 */
import { useMemo, useState } from "react";
import { MARKETS } from "../../nexus-core/markets";
import { Card, GREEN, Pill, Row, inputStyle, isFrench, tr } from "./ui";
import { LAST_REPORT_KEY, MARKET_TARGETS, MARKET_TIMEZONES, homeFromReport, langName, simulateVisitor, type ReportLike } from "./international";

function lastReport(): (ReportLike & { site?: string }) | null {
  try {
    const raw = window.sessionStorage.getItem(LAST_REPORT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const BROWSER_LANGS = ["fr-CA", "fr-FR", "en-CA", "en-US", "es-US", "nl-BE", "ar", "zh-CN"];

export default function NexusSimulatorPanel() {
  const lang = isFrench() ? "fr" : "en";
  const report = useMemo(lastReport, []);
  const home = useMemo(() => homeFromReport(report), [report]);
  const [market, setMarket] = useState("CA-QC");
  const [browserLang, setBrowserLang] = useState("fr-CA");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [timeZone, setTimeZone] = useState("");
  const [defaultLang, setDefaultLang] = useState("");
  const [mobileOff, setMobileOff] = useState(false);

  const view = simulateVisitor({ market, browserLang, device, timeZone: timeZone || undefined }, home, lang, new Date(), {
    defaultLang: defaultLang || undefined,
    mobileOff,
  });

  function pickMarket(code: string) {
    setMarket(code);
    const t = MARKET_TARGETS[code];
    if (t) setBrowserLang(`${t.required[0]}-${t.country}`);
    setTimeZone("");
  }

  const small = { ...inputStyle, padding: "6px 10px" };
  const bannerText: Record<string, [string, string]> = {
    fr: ["Cette page existe en français.", "Voir en français"],
    en: ["This page is also available in English.", "View in English"],
    es: ["Esta página también está disponible en español.", "Ver en español"],
  };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("International visitor simulator", "Simulateur de visiteur international")}>
        <p style={{ margin: "0 0 12px", opacity: 0.75, fontSize: 14, maxWidth: 780 }}>
          {tr(
            "Pick where the visitor comes from. NEXUS shows what they would see: the language suggested, prices, dates, phone and postal code formats, and reading direction.",
            "Choisissez d'où vient le visiteur. NEXUS montre ce qu'il verrait : la langue proposée, les prix, les dates, le format du téléphone et du code postal, et le sens de lecture."
          )}
        </p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {MARKETS.map((m) => (
            <Pill key={m.code} active={market === m.code} onClick={() => pickMarket(m.code)}>
              {m.name[lang]}
            </Pill>
          ))}
        </div>
        <div style={{ display: "grid", gap: 12, marginTop: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span style={{ opacity: 0.75 }}>{tr("Browser language", "Langue du navigateur")}</span>
            <select value={browserLang} onChange={(e) => setBrowserLang(e.target.value)} style={small}>
              {[...new Set([browserLang, ...BROWSER_LANGS])].map((l) => (
                <option key={l} value={l} style={{ color: "black" }}>
                  {l} · {langName(l.split("-")[0], lang)}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span style={{ opacity: 0.75 }}>{tr("Time zone", "Fuseau horaire")}</span>
            <input value={timeZone} onChange={(e) => setTimeZone(e.target.value)} placeholder={MARKET_TIMEZONES[market]} style={small} />
          </label>
          <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span style={{ opacity: 0.75 }}>{tr("lang.js default language", "Langue par défaut de lang.js")}</span>
            <select value={defaultLang} onChange={(e) => setDefaultLang(e.target.value)} style={small}>
              <option value="" style={{ color: "black" }}>{tr("none", "aucune")}</option>
              {["fr", "en", "es", "nl"].map((l) => (
                <option key={l} value={l} style={{ color: "black" }}>{langName(l, lang)}</option>
              ))}
            </select>
          </label>
          <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
            <span style={{ opacity: 0.75 }}>{tr("Device", "Appareil")}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <Pill active={device === "desktop"} onClick={() => setDevice("desktop")}>{tr("Computer", "Ordinateur")}</Pill>
              <Pill active={device === "mobile"} onClick={() => setDevice("mobile")}>{tr("Phone", "Cellulaire")}</Pill>
            </div>
          </div>
        </div>
        {device === "mobile" && (
          <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, marginTop: 10 }}>
            <input type="checkbox" checked={mobileOff} onChange={(e) => setMobileOff(e.target.checked)} />
            {tr("lang.js set to never show on phones", "lang.js réglé pour ne jamais s'afficher sur cellulaire")}
          </label>
        )}
        <p style={{ margin: "10px 0 0", fontSize: 12, opacity: 0.6 }}>
          {report?.site
            ? tr(`Site: ${report.site} (last check in this tab).`, `Site : ${report.site} (dernier diagnostic de cet onglet).`)
            : tr("No site checked in this tab yet: only formats are shown.", "Aucun site analysé dans cet onglet : seuls les formats sont montrés.")}
        </p>
      </Card>

      {view && (
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          <Card title={tr("What this visitor sees", "Ce que voit ce visiteur")}>
            <div
              dir={view.dir}
              lang={view.locale}
              style={{ position: "relative", minHeight: 150, borderRadius: 12, border: "1px solid rgba(255,255,255,0.12)", padding: 14, background: "rgba(0,0,0,0.25)", maxWidth: device === "mobile" ? 320 : undefined }}
            >
              <div style={{ fontSize: 12, opacity: 0.6 }}>{report?.site ?? "exemple.ca"}</div>
              <div style={{ fontSize: 22, fontWeight: 800, margin: "6px 0" }}>{view.samplePrice}</div>
              <div style={{ fontSize: 13, opacity: 0.8 }}>{view.sampleDate} · {view.localTime}</div>
              <div style={{ fontSize: 13, opacity: 0.8 }}>{view.phone} · {view.postalCode}</div>
              {view.suggestion && (
                <div
                  lang={view.suggestion.lang}
                  style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "10px 12px", borderRadius: 10, background: "#1a1a1a", border: `1px solid ${GREEN}`, fontSize: 13 }}
                >
                  <span style={{ flex: "1 1 160px" }}>{(bannerText[view.suggestion.lang] ?? bannerText.en)[0]}</span>
                  <span style={{ background: GREEN, color: "#0b0b0b", fontWeight: 700, padding: "6px 10px", borderRadius: 8 }}>
                    {(bannerText[view.suggestion.lang] ?? bannerText.en)[1]}
                  </span>
                </div>
              )}
            </div>
          </Card>
          <Card title={tr("Details", "Détails")}>
            <div style={{ display: "grid", gap: 6 }}>
              <Row label={tr("Locale", "Langue et région")} value={view.locale} />
              <Row label={tr("Reading direction", "Sens de lecture")} value={view.dir === "rtl" ? tr("right to left", "de droite à gauche") : tr("left to right", "de gauche à droite")} />
              <Row label={tr("Currency", "Devise")} value={view.currency} />
              <Row label={tr("Time zone", "Fuseau horaire")} value={view.timeZone} />
              <Row label={tr("Version in their language", "Version dans sa langue")} value={home ? (view.hasOwnLanguage ? tr("yes", "oui") : tr("no", "non")) : "—"} />
              <Row
                label={tr("lang.js banner", "Bandeau lang.js")}
                value={view.suggestion ? `${langName(view.suggestion.lang, lang)}` : tr("not shown", "pas affiché")}
              />
            </div>
            {view.warnings.length > 0 && (
              <ul style={{ margin: "12px 0 0", paddingInlineStart: 18, fontSize: 13, color: "#ffc83c", display: "grid", gap: 4 }}>
                {view.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
