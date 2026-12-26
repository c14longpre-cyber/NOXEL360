/**
 * NOXEL NEXUS — carte des versions (idée 7 de la v3) : pour chaque page lue, les langues
 * qui ont une version (la page elle-même ou un hreflang) et celles qui manquent.
 */
import { Card, GREEN, tr } from "./ui";

import { versionsMap, type Page } from "./versionsData";

export default function VersionsMap({ pages }: { pages: Page[] }) {
  const map = versionsMap(pages);
  if (map.langs.length < 2) return null;
  const path = (u: string) => {
    try {
      return new URL(u).pathname || "/";
    } catch {
      return u;
    }
  };
  return (
    <Card title={tr("Versions map", "Carte des versions")}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 13, minWidth: 320 }}>
          <thead>
            <tr style={{ opacity: 0.6 }}>
              <th style={{ textAlign: "start", padding: "4px 8px" }}>{tr("Page", "Page")}</th>
              {map.langs.map((l) => (
                <th key={l} style={{ padding: "4px 8px" }}>{l.toUpperCase()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {map.rows.map((r) => (
              <tr key={r.url} style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <td style={{ padding: "6px 8px", wordBreak: "break-all" }}>{path(r.url)}</td>
                {map.langs.map((l) => (
                  <td key={l} style={{ padding: "6px 8px", textAlign: "center", color: r.has[l] ? GREEN : "#ff6b6b", fontWeight: 700 }} aria-label={r.has[l] ? tr("version found", "version trouvée") : tr("missing", "manquante")}>
                    {r.has[l] ? "✓" : "✕"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: "10px 0 0", fontSize: 12, opacity: 0.6 }}>
        {tr("✓ = the page is in that language or points to its version with hreflang.", "✓ = la page est dans cette langue ou mène à sa version par hreflang.")}
      </p>
    </Card>
  );
}
