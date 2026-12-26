/**
 * NOXEL NEXUS pro (v3) — données pures des onglets « Contenu régionalisé » et
 * « Projets clients ». Les appels passent par /api/nexus-pro (compte obligatoire).
 */
export const PRO_API = "/api/nexus-pro";
export const MAX_TEXT = 4000;

export type RegionalTarget = { market: string; lang: "fr" | "en"; fr: string; en: string };

/** Cibles proposées ; chaque langue fait partie des langues du marché (nexus-core/markets.ts). */
export const REGIONAL_TARGETS: RegionalTarget[] = [
  { market: "CA-QC", lang: "fr", fr: "Québec, français", en: "Quebec, French" },
  { market: "CA-EN", lang: "en", fr: "Canada anglais", en: "English Canada" },
  { market: "CA-NB", lang: "fr", fr: "Nouveau-Brunswick, français", en: "New Brunswick, French" },
  { market: "CA-NB", lang: "en", fr: "Nouveau-Brunswick, anglais", en: "New Brunswick, English" },
  { market: "FR", lang: "fr", fr: "France", en: "France" },
  { market: "BE", lang: "fr", fr: "Belgique, français", en: "Belgium, French" },
  { market: "US", lang: "en", fr: "États-Unis", en: "United States" },
];

export const CONTENT_KINDS = [
  { id: "web", fr: "Page web", en: "Web page" },
  { id: "email", fr: "Courriel ou infolettre", en: "Email or newsletter" },
  { id: "social", fr: "Réseaux sociaux", en: "Social media" },
  { id: "ad", fr: "Publicité", en: "Ad" },
] as const;

export const targetKey = (t: { market: string; lang: string }) => `${t.market}:${t.lang}`;
export const targetLabel = (t: { market: string; lang: string }, lang: "fr" | "en") =>
  REGIONAL_TARGETS.find((x) => targetKey(x) === targetKey(t))?.[lang] ?? targetKey(t);

/** +5, −3 ou 0 pour l'avant/après. */
export function delta(n: number | null | undefined): string {
  if (n == null) return "";
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0";
}

/** Noms courts des vérifications de visibilité IA (mêmes codes que le serveur). */
export const AI_CHECK_LABEL: Record<string, { fr: string; en: string }> = {
  ai_search_bots: { fr: "Robots de recherche des IA autorisés", en: "AI search bots allowed" },
  indexable_languages: { fr: "Chaque langue est lisible par les robots", en: "Every language can be read by bots" },
  declared_languages: { fr: "Langues déclarées (lang et hreflang)", en: "Languages declared (lang and hreflang)" },
  both_languages: { fr: "Contenu en français et en anglais", en: "Content in French and English" },
  structured_data: { fr: "Entreprise décrite en données structurées", en: "Business described in structured data" },
  llms_txt: { fr: "Fichier llms.txt", en: "llms.txt file" },
};

export type Snapshot = {
  id: string;
  checkedAt: string;
  score: number;
  aiScore: number | null;
  summary: { codes: Record<string, number>; titles?: Record<string, { fr: string; en: string }>; aiFailed: string[]; pages: number };
};

/** Titre d'un problème pour l'avant/après : celui gardé avec l'analyse, sinon le code. */
export function issueTitle(code: string, lang: "fr" | "en", ...snaps: (Snapshot | null | undefined)[]): string {
  for (const s of snaps) {
    const t = s?.summary.titles?.[code];
    if (t) return t[lang];
  }
  return code.replace(/_/g, " ");
}

/** Styles d'écriture (mêmes codes que le serveur). Au Québec, aucun style n'autorise le familier. */
export const WRITING_STYLES = [
  { id: "professional", fr: "Professionnel", en: "Professional", hintFr: "Clair et crédible", hintEn: "Clear and credible" },
  { id: "dynamic", fr: "Dynamique", en: "Dynamic", hintFr: "Rythme vif, verbes d'action", hintEn: "Fast pace, action verbs" },
  { id: "plain", fr: "Vulgarisé", en: "Plain language", hintFr: "Mots simples, sans jargon", hintEn: "Simple words, no jargon" },
  { id: "warm", fr: "Chaleureux et rassurant", en: "Warm and reassuring", hintFr: "Patient, vouvoiement, pour les aînés", hintEn: "Patient and respectful, for seniors" },
  { id: "youthful", fr: "Jeune et branché", en: "Young and trendy", hintFr: "Tutoiement, sans argot", hintEn: "Casual, no slang" },
  { id: "premium", fr: "Haut de gamme", en: "Premium", hintFr: "Élégant et sobre", hintEn: "Elegant and restrained" },
] as const;
export const MAX_STYLES = 3;
/** Nombre maximal de versions par demande (marchés × styles), comme le serveur. */
export const MAX_VERSIONS = 6;
export const styleLabel = (id: string, lang: "fr" | "en") => WRITING_STYLES.find((s) => s.id === id)?.[lang] ?? id;
