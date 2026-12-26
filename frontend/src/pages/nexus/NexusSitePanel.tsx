/**
 * NOXEL NEXUS — onglet « Pour votre site » (idées 14 et 15 du doc NEXUS).
 * 1. Le petit script à coller sur le site d'un client : il propose la bonne
 *    langue au visiteur, sans témoin ni appel réseau (public/nexus/v1/lang.js).
 * 2. Le service NEXUS commun (/api/nexus/v1) que les modules NOXEL et
 *    Maestro peuvent lire : langue, fêtes, profils de marché.
 */
import { useState } from "react";
import { Card, Pill, inputStyle, tr } from "./ui";

const SCRIPT_URL = "https://noxel360.com/nexus/v1/lang.js";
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

export default function NexusSitePanel() {
  const [position, setPosition] = useState<"bottom-right" | "bottom-left">("bottom-right");
  const [accent, setAccent] = useState("#3ddc84");
  const [copied, setCopied] = useState(false);
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : "#3ddc84";
  const snippet = `<script src="${SCRIPT_URL}" defer data-position="${position}" data-accent="${safeAccent}"></script>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Card title={tr("Language suggestion for your website", "Suggestion de langue pour votre site")}>
        <p style={{ margin: 0, opacity: 0.8, fontSize: 14, maxWidth: 760 }}>
          {tr(
            "Paste this line before </body>. When a visitor prefers another language your site offers (their browser language, or French in Quebec), a small banner suggests the right page. No cookie, no network call, no data sent to NOXEL. It needs hreflang tags: check them in the Bilingual site tab.",
            "Collez cette ligne avant </body>. Quand un visiteur préfère une autre langue offerte par votre site (la langue de son navigateur, ou le français au Québec), un petit bandeau lui propose la bonne page. Aucun témoin, aucun appel réseau, aucune donnée envoyée à NOXEL. Il faut des balises hreflang : vérifiez-les dans l'onglet Site bilingue."
          )}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}>
          <Pill active={position === "bottom-right"} onClick={() => setPosition("bottom-right")}>
            {tr("Bottom right", "En bas à droite")}
          </Pill>
          <Pill active={position === "bottom-left"} onClick={() => setPosition("bottom-left")}>
            {tr("Bottom left", "En bas à gauche")}
          </Pill>
          <label style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 13 }}>
            {tr("Color", "Couleur")}
            <input
              type="text"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              style={{ ...inputStyle, width: 110, padding: "6px 10px" }}
              aria-label={tr("Banner color", "Couleur du bandeau")}
            />
          </label>
        </div>
        <Code>{snippet}</Code>
        <div style={{ marginTop: 10 }}>
          <Pill onClick={copy}>{copied ? tr("Copied", "Copié") : tr("Copy the line", "Copier la ligne")}</Pill>
        </div>
        <p style={{ margin: "12px 0 0", fontSize: 12, opacity: 0.6 }}>
          {tr(
            "The visitor's 'no thanks' is kept for the current tab only (sessionStorage).",
            "Le « non merci » du visiteur est gardé pour l'onglet en cours seulement (sessionStorage)."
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
