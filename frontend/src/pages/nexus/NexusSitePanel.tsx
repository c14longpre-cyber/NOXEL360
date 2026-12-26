/**
 * NOXEL NEXUS — onglet « Pour votre site » (idées 14 et 15 du doc NEXUS).
 * 1. Le petit script à coller sur le site d'un client : il propose la bonne
 *    langue au visiteur, sans témoin ni appel réseau (public/nexus/v1/lang.js).
 * 2. Le service NEXUS commun (/api/nexus/v1) que les modules NOXEL et
 *    Maestro peuvent lire : langue, fêtes, profils de marché.
 */
import { useState, type ReactNode } from "react";
import { Card, Pill, inputStyle, tr } from "./ui";
import { buildLangSnippet, type Detect, type Position } from "./langSnippet";

const API = "https://api.noxel360.com/api/nexus/v1";

function Code({ children }: { children: string }) {
  return (
    <pre
      style={{
        margin: "8px 0 0",
        padding: 12,
        borderRadius: 10,
        background: "rgba(0,0,0,0.45)",
        border: "1px solid rgba(255,255,255,0.1)",
        overflowX: "auto",
        fontSize: 13,
        whiteSpace: "pre-wrap",
        wordBreak: "break-all",
      }}
    >
      <code>{children}</code>
    </pre>
  );
}

const POSITIONS: { v: Position; en: string; fr: string }[] = [
  { v: "bottom-right", en: "Bottom right", fr: "En bas à droite" },
  { v: "bottom-left", en: "Bottom left", fr: "En bas à gauche" },
  { v: "top-right", en: "Top right", fr: "En haut à droite" },
  { v: "top-left", en: "Top left", fr: "En haut à gauche" },
];

const DETECTS: { v: Detect; en: string; fr: string }[] = [
  { v: "auto", en: "Browser + Quebec", fr: "Navigateur + Québec" },
  { v: "browser", en: "Browser only", fr: "Navigateur seulement" },
  { v: "off", en: "Off (default language only)", fr: "Aucune (langue par défaut seulement)" },
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 4, fontSize: 13 }}>
      <span style={{ opacity: 0.75 }}>{label}</span>
      {children}
    </label>
  );
}

export default function NexusSitePanel() {
  const [position, setPosition] = useState<Position>("bottom-right");
  const [accent, setAccent] = useState("#3ddc84");
  const [languages, setLanguages] = useState("");
  const [defaultLang, setDefaultLang] = useState("");
  const [detect, setDetect] = useState<Detect>("auto");
  const [delay, setDelay] = useState("");
  const [mobileOff, setMobileOff] = useState(false);
  const [exclude, setExclude] = useState("");
  const [copied, setCopied] = useState(false);
  const snippet = buildLangSnippet({
    position,
    accent,
    languages,
    defaultLang,
    detect,
    delay: Number(delay) || 0,
    mobileOff,
    exclude,
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const small = { ...inputStyle, padding: "6px 10px" };

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Language suggestion for your website", "Suggestion de langue pour votre site")}>
        <p style={{ margin: 0, opacity: 0.8, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Paste this line before </body>. When a visitor prefers another language your site offers (their browser language, or French in Quebec), a small banner suggests the right page. No cookie, no network call, no data sent to NOXEL. It needs hreflang tags: check them in the International check tab.",
            "Collez cette ligne avant </body>. Quand un visiteur préfère une autre langue offerte par votre site (la langue de son navigateur, ou le français au Québec), un petit bandeau lui propose la bonne page. Aucun témoin, aucun appel réseau, aucune donnée envoyée à NOXEL. Il faut des balises hreflang : vérifiez-les dans l'onglet Diagnostic international."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          {POSITIONS.map((p) => (
            <Pill key={p.v} active={position === p.v} onClick={() => setPosition(p.v)}>
              {tr(p.en, p.fr)}
            </Pill>
          ))}
        </div>
        <div style={{ display: "grid", gap: 12, marginTop: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          <Field label={tr("Color", "Couleur")}>
            <input type="text" value={accent} onChange={(e) => setAccent(e.target.value)} style={small} />
          </Field>
          <Field label={tr("Languages offered (e.g. fr,en)", "Langues proposées (ex. fr,en)")}>
            <input type="text" value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder={tr("all", "toutes")} style={small} />
          </Field>
          <Field label={tr("Default language (e.g. fr)", "Langue par défaut (ex. fr)")}>
            <input type="text" value={defaultLang} onChange={(e) => setDefaultLang(e.target.value)} placeholder={tr("none", "aucune")} style={small} />
          </Field>
          <Field label={tr("Delay before showing (ms)", "Délai avant l'affichage (ms)")}>
            <input type="number" min={0} max={30000} step={500} value={delay} onChange={(e) => setDelay(e.target.value)} placeholder="0" style={small} />
          </Field>
          <Field label={tr("Pages without the banner (e.g. /cart,/checkout/*)", "Pages sans bandeau (ex. /panier,/checkout/*)")}>
            <input type="text" value={exclude} onChange={(e) => setExclude(e.target.value)} style={small} />
          </Field>
          <Field label={tr("Detection", "Détection")}>
            <select value={detect} onChange={(e) => setDetect(e.target.value as Detect)} style={small}>
              {DETECTS.map((d) => (
                <option key={d.v} value={d.v} style={{ color: "black" }}>
                  {tr(d.en, d.fr)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13, marginTop: 12 }}>
          <input type="checkbox" checked={mobileOff} onChange={(e) => setMobileOff(e.target.checked)} />
          {tr("Never on phones (screens under 768 px)", "Jamais sur cellulaire (écrans de moins de 768 px)")}
        </label>
        <Code>{snippet}</Code>
        <div style={{ marginTop: 10 }}>
          <Pill onClick={copy}>{copied ? tr("Copied", "Copié") : tr("Copy the line", "Copier la ligne")}</Pill>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.6 }}>
          {tr(
            "To turn it off on one page, add <meta name=\"nexus-lang\" content=\"off\"> to that page. The visitor's 'no thanks' is kept for the current tab only (sessionStorage).",
            "Pour l'éteindre sur une seule page, ajoutez <meta name=\"nexus-lang\" content=\"off\"> à cette page. Le « non merci » du visiteur est gardé pour l'onglet en cours seulement (sessionStorage)."
          )}
        </p>
      </Card>

      <Card title={tr("NEXUS common service (for NOXEL modules)", "Service NEXUS commun (pour les modules NOXEL)")}>
        <p style={{ margin: 0, opacity: 0.8, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "One place for language, region, holidays and market profiles. Read-only, no account, no cookie. The NOXEL sites can read it from the browser.",
            "Un seul endroit pour la langue, la région, les fêtes et les profils de marché. Lecture seule, sans compte ni témoin. Les sites NOXEL peuvent le lire depuis le navigateur."
          )}
        </p>
        <Code>{`GET ${API}/resolve?country=CA&subdivision=CA-QC&languages=en-US,fr
GET ${API}/countries/CA
GET ${API}/holidays?region=CA-QC&year=2027
GET ${API}/holidays.ics?region=CA-QC&year=2027&lang=fr
GET ${API}/markets?codes=CA-QC,FR&lang=fr`}</Code>
      </Card>
    </div>
  );
}
