import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { adRegion } from "../../nexus-core/adRules";
import { GREEN, isFrench, tr } from "./ui";
const COLOR = { high: "#ff6b6b", medium: "#ffc83c", low: "rgba(255,255,255,0.7)" };
export default function AdFindings({ findings, compact }) {
    const lang = isFrench() ? "fr" : "en";
    return (_jsx("ul", { style: { margin: 0, paddingInlineStart: 18, display: "grid", gap: compact ? 4 : 8, fontSize: compact ? 13 : 14 }, children: findings.map((f, i) => (_jsxs("li", { style: { color: COLOR[f.level] }, children: [_jsxs("b", { children: [adRegion(f.region)?.name[lang] ?? f.region, " : "] }), f.message[lang], f.matches.length > 0 && _jsxs("span", { style: { opacity: 0.8 }, children: [" (", f.matches.join(", "), ")"] }), !compact && f.rule && (_jsxs(_Fragment, { children: [" ", _jsx("a", { href: f.rule.source.url, target: "_blank", rel: "noopener noreferrer", style: { color: GREEN, fontSize: 12 }, children: tr("Source", "Source") })] }))] }, `${f.region}-${f.code}-${i}`))) }));
}
