import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * NOXEL NEXUS — carte des versions (idée 7 de la v3) : pour chaque page lue, les langues
 * qui ont une version (la page elle-même ou un hreflang) et celles qui manquent.
 */
import { Card, GREEN, tr } from "./ui";
import { versionsMap } from "./versionsData";
export default function VersionsMap({ pages }) {
    const map = versionsMap(pages);
    if (map.langs.length < 2)
        return null;
    const path = (u) => {
        try {
            return new URL(u).pathname || "/";
        }
        catch {
            return u;
        }
    };
    return (_jsxs(Card, { title: tr("Versions map", "Carte des versions"), children: [_jsx("div", { style: { overflowX: "auto" }, children: _jsxs("table", { style: { borderCollapse: "collapse", fontSize: 13, minWidth: 320 }, children: [_jsx("thead", { children: _jsxs("tr", { style: { opacity: 0.6 }, children: [_jsx("th", { style: { textAlign: "start", padding: "4px 8px" }, children: tr("Page", "Page") }), map.langs.map((l) => (_jsx("th", { style: { padding: "4px 8px" }, children: l.toUpperCase() }, l)))] }) }), _jsx("tbody", { children: map.rows.map((r) => (_jsxs("tr", { style: { borderTop: "1px solid rgba(255,255,255,0.08)" }, children: [_jsx("td", { style: { padding: "6px 8px", wordBreak: "break-all" }, children: path(r.url) }), map.langs.map((l) => (_jsx("td", { style: { padding: "6px 8px", textAlign: "center", color: r.has[l] ? GREEN : "#ff6b6b", fontWeight: 700 }, "aria-label": r.has[l] ? tr("version found", "version trouvée") : tr("missing", "manquante"), children: r.has[l] ? "✓" : "✕" }, l)))] }, r.url))) })] }) }), _jsx("p", { style: { margin: "10px 0 0", fontSize: 12, opacity: 0.6 }, children: tr("✓ = the page is in that language or points to its version with hreflang.", "✓ = la page est dans cette langue ou mène à sa version par hreflang.") })] }));
}
