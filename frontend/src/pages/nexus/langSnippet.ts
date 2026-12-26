/**
 * NOXEL NEXUS — fabrique la ligne à coller pour lang.js, avec ses options
 * (idée 4 de la v2). Seules les options différentes du défaut sont écrites.
 */
export const LANG_SCRIPT_URL = "https://noxel360.com/nexus/v1/lang.js";

export type Position = "bottom-right" | "bottom-left" | "top-right" | "top-left";
export type Detect = "auto" | "browser" | "off";

export type LangOptions = {
  position?: Position;
  accent?: string;
  languages?: string;
  defaultLang?: string;
  detect?: Detect;
  delay?: number;
  mobileOff?: boolean;
  exclude?: string;
};

const LANG_LIST = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;

/** Nettoie une liste « fr, en-CA ; es » en « fr,en-CA,es » (codes valides seulement). */
export function cleanLangList(v: string): string {
  return v
    .split(/[\s,;]+/)
    .map((c) => c.trim())
    .filter((c) => LANG_LIST.test(c))
    .join(",");
}

/** Nettoie « /panier, checkout/* » en « /panier,/checkout/* » (chemins seulement, pas d'adresse ni de guillemet). */
export function cleanPaths(v: string): string {
  return v
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p && !/["<>\s]/.test(p) && !/^[a-z]+:/i.test(p))
    .map((p) => (p.startsWith("/") ? p : `/${p}`))
    .join(",");
}

export function buildLangSnippet(o: LangOptions): string {
  const attrs: string[] = [];
  if (o.position && o.position !== "bottom-right") attrs.push(`data-position="${o.position}"`);
  const accent = o.accent && /^#[0-9a-fA-F]{3,8}$/.test(o.accent) ? o.accent : "#3ddc84";
  if (accent.toLowerCase() !== "#3ddc84") attrs.push(`data-accent="${accent}"`);
  const langs = cleanLangList(o.languages ?? "");
  if (langs) attrs.push(`data-languages="${langs}"`);
  const def = cleanLangList(o.defaultLang ?? "").split(",")[0];
  if (def) attrs.push(`data-default-lang="${def}"`);
  if (o.detect && o.detect !== "auto") attrs.push(`data-detect="${o.detect}"`);
  const delay = Math.min(Math.max(Math.round(o.delay ?? 0), 0), 30000);
  if (delay) attrs.push(`data-delay="${delay}"`);
  if (o.mobileOff) attrs.push(`data-mobile="off"`);
  const ex = cleanPaths(o.exclude ?? "");
  if (ex) attrs.push(`data-exclude="${ex}"`);
  return `<script src="${LANG_SCRIPT_URL}" defer${attrs.length ? " " + attrs.join(" ") : ""}></script>`;
}
