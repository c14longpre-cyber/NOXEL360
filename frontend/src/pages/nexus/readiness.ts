/**
 * NOXEL NEXUS Readiness Score (v3) : le contrôle technique d'un site avant sa croissance.
 * Six dimensions, chacune lue chez l'outil NOXEL qui la fait déjà, sans la refaire ici :
 * conformité légale (NOXEL SEO, Conformité), conformité publicitaire et confiance (NEXUS),
 * visibilité SEO et IA (NOXEL SEO, AEO + GEO), expérience (NOXEL SEO, SXO : vitesse, mobile,
 * navigation, accessibilité de base) et réputation (NEXUS, première version : ce que le site
 * dit de l'entreprise ; avis et annuaires pas encore vérifiés). Module pur : il reçoit les
 * réponses des outils et calcule les notes et le plan d'action.
 */
export type T2 = { fr: string; en: string };
export type DimCode = "legal" | "ads" | "trust" | "seo_ai" | "ux" | "reputation";
export type DimStatus = "done" | "error" | "soon";
export type Action = { dim: DimCode; priority: 1 | 2 | 3; text: string };
export type Dimension = { code: DimCode; score: number | null; status: DimStatus; actions: Action[]; error?: string };
export type Lang = "fr" | "en";

export const DIMENSIONS: { code: DimCode; label: T2; source: T2 }[] = [
  { code: "legal", label: { fr: "Conformité légale", en: "Legal compliance" }, source: { fr: "NOXEL SEO, Conformité", en: "NOXEL SEO, Compliance" } },
  { code: "ads", label: { fr: "Conformité publicitaire", en: "Advertising compliance" }, source: { fr: "NEXUS, normes publicitaires", en: "NEXUS, advertising standards" } },
  { code: "trust", label: { fr: "Confiance commerciale", en: "Business trust" }, source: { fr: "NEXUS, normes commerciales", en: "NEXUS, business standards" } },
  { code: "seo_ai", label: { fr: "Visibilité SEO et IA", en: "SEO and AI visibility" }, source: { fr: "NOXEL SEO, AEO et GEO", en: "NOXEL SEO, AEO and GEO" } },
  { code: "ux", label: { fr: "Expérience utilisateur", en: "User experience" }, source: { fr: "NOXEL SEO, SXO", en: "NOXEL SEO, SXO" } },
  { code: "reputation", label: { fr: "Réputation numérique", en: "Online reputation" }, source: { fr: "NEXUS, réputation (première version)", en: "NEXUS, reputation (first version)" } },
];

/** Marchés proposés : région de NOXEL Conformité et régions publicitaires de NEXUS. */
export const READINESS_MARKETS: { code: string; label: T2; legal: string; ads: string[] }[] = [
  { code: "qc", label: { fr: "Québec", en: "Quebec" }, legal: "qc", ads: ["CA-QC", "CA"] },
  { code: "ca", label: { fr: "Canada (hors Québec)", en: "Canada (outside Quebec)" }, legal: "ca", ads: ["CA"] },
  { code: "fr", label: { fr: "France et UE", en: "France and EU" }, legal: "eu", ads: ["FR", "EU"] },
  { code: "us", label: { fr: "États-Unis", en: "United States" }, legal: "us", ads: ["US"] },
];

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const pick = (t: T2, lang: Lang) => t[lang];

/** NOXEL Conformité : part des critères respectés (partiel = moitié), P1 non respectés en priorité. */
export function legalFrom(data: any): Dimension {
  const s = data?.summary;
  const counted = s ? s.pass + s.fail + s.partial : 0;
  const results: any[] = Array.isArray(data?.results) ? data.results : [];
  const actions: Action[] = results
    .filter((r) => r.state === "fail" || r.state === "partial")
    .map((r) => ({ dim: "legal" as const, priority: (r.priority === "P1" ? 1 : r.priority === "P2" ? 2 : 3) as 1 | 2 | 3, text: r.fix || r.title }));
  return { code: "legal", status: "done", score: counted ? clamp(((s.pass + s.partial / 2) / counted) * 100) : null, actions };
}

/** Normes publicitaires sur le texte de l'accueil : −25 par risque élevé, −10 par risque moyen. */
export function adsFrom(findings: any[] | undefined, lang: Lang): Dimension {
  const list = Array.isArray(findings) ? findings : [];
  const high = list.filter((f) => f.level === "high").length;
  const medium = list.filter((f) => f.level === "medium").length;
  return {
    code: "ads",
    status: "done",
    score: clamp(100 - 25 * high - 10 * medium),
    actions: list
      .filter((f) => f.level !== "low")
      .map((f) => ({ dim: "ads" as const, priority: (f.level === "high" ? 1 : 2) as 1 | 2, text: pick(f.message, lang) })),
  };
}

/** Confiance : le score du rapport NEXUS, chaque vérification manquante ou à améliorer devient une action. */
export function trustDimFrom(report: any, lang: Lang): Dimension {
  const checks: any[] = Array.isArray(report?.checks) ? report.checks : [];
  return {
    code: "trust",
    status: "done",
    score: typeof report?.score === "number" ? report.score : null,
    actions: checks
      .filter((c) => c.status === "fail" || c.status === "warn")
      .map((c) => ({ dim: "trust" as const, priority: (c.status === "fail" ? 1 : 2) as 1 | 2, text: `${pick(c.label, lang)} : ${pick(c.detail, lang)}` })),
  };
}

/**
 * Conseils de NOXEL SEO : un par vérification en échec (la plus faible d'abord), puis ses
 * recommandations générales ; les quasi-doublons sont retirés (ex. deux conseils FAQPage).
 */
export function toolTips(results: any[], max: number): string[] {
  const failing = results
    .flatMap((r) => Object.values(r?.checks ?? {}) as any[])
    .filter((c) => c && c.pass === false && Array.isArray(c.tips) && c.tips.length && c.maxScore > 0)
    .sort((a, b) => a.score / a.maxScore - b.score / b.maxScore)
    .map((c) => String(c.tips[0]));
  const general = results.flatMap((r) => (Array.isArray(r?.topRecommendations) ? r.topRecommendations : [])).map(String);
  const out: string[] = [];
  const keys: Set<string>[] = [];
  const techSeen = new Set<string>();
  for (const tip of [...failing, ...general]) {
    const k = new Set((tip.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9-]{4,}/g) ?? []).filter((w) => !["ajoutez", "votre", "pages", "pour", "avec", "your", "add"].includes(w)));
    // Nom technique en casse mixte (FAQPage, BreadcrumbList…) : le même sujet, même formulé autrement
    const tech = (tip.match(/[A-Za-z]{4,}/g) ?? []).filter((w) => /[a-z]/.test(w) && (w.slice(1).match(/[A-Z]/g) ?? []).length >= 1);
    const dup =
      tech.some((t) => techSeen.has(t)) ||
      keys.some((o) => {
        const inter = [...k].filter((w) => o.has(w)).length;
        return inter / Math.max(1, Math.min(k.size, o.size)) >= 0.6;
      });
    if (dup || !k.size) continue;
    tech.forEach((t) => techSeen.add(t));
    keys.push(k);
    out.push(tip);
    if (out.length >= max) break;
  }
  return out;
}

/** SEO et IA : moyenne des scores AEO et GEO de NOXEL SEO, et leurs conseils. */
export function seoAiFrom(aeo: any, geo: any): Dimension {
  const scores = [aeo?.score, geo?.score].filter((n): n is number => typeof n === "number");
  return {
    code: "seo_ai",
    status: scores.length ? "done" : "error",
    score: scores.length ? clamp(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    actions: toolTips([aeo, geo].filter(Boolean), 6).map((text, i) => ({ dim: "seo_ai" as const, priority: (i < 2 ? 2 : 3) as 2 | 3, text })),
  };
}

/** Expérience : score SXO de NOXEL SEO (vitesse, mobile, navigation, accessibilité de base…). */
export function uxFrom(sxo: any): Dimension {
  return {
    code: "ux",
    status: typeof sxo?.score === "number" ? "done" : "error",
    score: typeof sxo?.score === "number" ? clamp(sxo.score) : null,
    actions: toolTips(sxo ? [sxo] : [], 5).map((text, i) => ({ dim: "ux" as const, priority: (i < 2 ? 2 : 3) as 2 | 3, text })),
  };
}

export const REPUTATION_SOON: Dimension = { code: "reputation", score: null, status: "soon", actions: [] };

/** Réputation : le score du rapport NEXUS (sans les points pas encore vérifiables). */
export function reputationDimFrom(report: any, lang: Lang): Dimension {
  const checks: any[] = Array.isArray(report?.checks) ? report.checks : [];
  return {
    code: "reputation",
    status: typeof report?.score === "number" ? "done" : "error",
    score: typeof report?.score === "number" ? report.score : null,
    actions: checks
      .filter((c) => c.status === "fail" || c.status === "warn")
      .map((c) => ({ dim: "reputation" as const, priority: (c.status === "fail" ? 2 : 3) as 2 | 3, text: `${pick(c.label, lang)} : ${pick(c.detail, lang)}` })),
  };
}

/** Score global : moyenne des dimensions mesurées (celles à venir ou en erreur ne comptent pas). */
export function readinessScore(dims: Dimension[]): number | null {
  const s = dims.filter((d) => d.status === "done" && typeof d.score === "number").map((d) => d.score as number);
  return s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length) : null;
}

/** Plan d'action : priorité 1 d'abord, puis l'ordre des dimensions ; sans doublon ; max actions. */
export function actionPlan(dims: Dimension[], max = 12): Action[] {
  const order = DIMENSIONS.map((d) => d.code);
  const seen = new Set<string>();
  return dims
    .flatMap((d) => d.actions)
    .sort((a, b) => a.priority - b.priority || order.indexOf(a.dim) - order.indexOf(b.dim))
    .filter((a) => {
      const k = a.text.trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, max);
}

/** Domaine attendu par les outils de NOXEL SEO (sans protocole, sans www, sans chemin). */
export function domainOf(url: string): string | null {
  try {
    const u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
    return u.hostname.replace(/^www\./i, "") || null;
  } catch {
    return null;
  }
}
