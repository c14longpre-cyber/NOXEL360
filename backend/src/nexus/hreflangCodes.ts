/**
 * NOXEL NEXUS — validité d'un code hreflang : langue ISO 639-1 (2 lettres),
 * région ISO 3166-1 facultative (2 lettres) ou « x-default ».
 * Erreurs fréquentes corrigées : en-UK → en-GB, fr-QC → fr-CA, etc.
 */

const LANGS = new Set(
  ("aa ab af ak am an ar as av ay az ba be bg bh bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el en eo es et eu " +
    "fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko " +
    "kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl " +
    "ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk tl tn to tr ts tt tw ty ug uk ur uz " +
    "ve vi vo wa wo xh yi yo za zh zu").split(" ")
);

/** Régions souvent inventées : la bonne valeur. */
const REGION_FIXES: Record<string, string> = {
  "en-uk": "en-GB",
  "fr-qc": "fr-CA",
  "en-qc": "en-CA",
  "fr-fr-ca": "fr-CA",
  "es-la": "es-419",
  "en-eu": "en (pas de région « EU »)",
  "zh-cn-hans": "zh-Hans-CN",
};

export type CodeCheck = { valid: boolean; suggestion?: string };

export function checkHreflangCode(code: string): CodeCheck {
  const c = code.trim().toLowerCase();
  if (c === "x-default") return { valid: true };
  if (REGION_FIXES[c]) return { valid: false, suggestion: REGION_FIXES[c] };
  const parts = c.split("-");
  if (!LANGS.has(parts[0])) {
    if (parts[0].length === 3) return { valid: true }; // ISO 639-2/3 (ex. « fil »), accepté par Google
    return { valid: false };
  }
  if (parts.length === 1) return { valid: true };
  // langue-écriture-région (zh-Hant-TW) ou langue-région (fr-CA) ou région numérique (es-419)
  const rest = parts.slice(1);
  const ok = rest.every((p, i) => (i === 0 && p.length === 4) || /^[a-z]{2}$/.test(p) || /^\d{3}$/.test(p));
  return ok ? { valid: true } : { valid: false };
}
