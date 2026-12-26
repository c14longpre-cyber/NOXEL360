// COPIE GÉNÉRÉE de frontend/src/nexus-core par backend/scripts/sync-nexus-core.mjs — ne pas modifier ici.
/**
 * NOXEL NEXUS — vérificateur d'annonce (normes publicitaires, v3).
 * Lit le texte d'une publicité ou d'une publication et signale les risques par région :
 * langue, enfants, allégations vertes, superlatifs, mention « publicité », secteurs
 * réglementés. Repère des mots, ne juge pas : chaque alerte renvoie à une règle sourcée
 * de adRules.ts. Module pur (sans import réseau).
 */
import { adRegion, type AdRule, type T2 } from "./adRules.js";

export type AdOptions = {
  /** Contenu payé, commandité ou fait avec un influenceur. */
  paid?: boolean;
  /** Public visé : enfants (moins de 13 ans au Québec). */
  children?: boolean;
  /** Visage ou silhouette retouchés ou créés par IA. */
  retouched?: boolean;
};

export type AdFinding = {
  region: string;
  code: string;
  level: "high" | "medium" | "low";
  message: T2;
  /** Mots trouvés dans le texte (vide si l'alerte vient d'une option). */
  matches: string[];
  rule?: Pick<AdRule, "id" | "topic" | "source" | "confidence">;
};

/** Repère des mots entiers, lettres accentuées comprises. */
const words = (list: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${list.join("|")})(?![\\p{L}\\p{N}])`, "giu");

const PATTERNS: Record<string, RegExp> = {
  green: words([
    "éco-?responsables?", "écologiques?", "respectueu(?:x|se)s? de l['’]environnement", "verts? pour la planète", "carboneutres?", "neutres? en carbone",
    "zéro carbone", "carbone compensé", "biodégradables?", "durables?",
    "eco-?friendly", "environmentally friendly", "green", "carbon[ -]neutral", "net[ -]zero", "climate[ -]neutral", "sustainable", "biodegradable", "planet[ -]friendly",
  ]),
  offset: words(["compens(?:é|ée|és|ées|ation)", "offset(?:s|ting)?", "carbon credits?", "crédits? carbone"]),
  superlative: words([
    "le meilleur", "la meilleure", "les meilleur(?:e)?s", "meilleur au (?:Québec|Canada|monde)", "numéro 1", "n[°o] ?1", "#1", "no ?1", "le plus (?:grand|bas|rapide|fiable)",
    "imbattables?", "inégalé(?:e)?s?", "leader", "unique au monde", "best", "number one", "the most", "unbeatable", "world['’]s (?:best|first)",
  ]),
  guarantee: words(["garanti(?:e|s|es)?", "100 ?%", "sans risque", "guaranteed?", "risk[ -]free"]),
  children: words(["enfants?", "jouets?", "pour les petits", "bonbons?", "dessins? animés?", "kids?", "children", "toys?", "cartoons?"]),
  alcohol: words(["bières?", "vins?", "alcool", "spiritueux", "cocktails?", "whisky", "vodka", "beer", "wine", "liquor", "spirits"]),
  gambling: words(["casino", "paris sportifs", "pari", "loterie", "jackpot", "machines? à sous", "betting", "bet", "gambling", "slots?"]),
  health: words(["guéri(?:t|r|son)", "soigne", "miracle", "perte de poids", "maigrir", "cure[sd]?", "heals?", "weight loss", "clinically proven", "cliniquement prouvé"]),
  reviews: words(["avis", "témoignages?", "5 étoiles", "cinq étoiles", "reviews?", "testimonials?", "5 stars?"]),
  sponsorTags: words(["publicité", "collaboration commerciale", "partenariat rémunéré", "commandité", "#pub", "#ad", "advertisement", "sponsored", "paid partnership", "広告", "PR"]),
  frDisclosure: words(["publicité", "collaboration commerciale"]),
  frRetouch: words(["image retouchée", "images retouchées", "image virtuelle", "images virtuelles"]),
  frBanned: words(["chirurgie esthétique", "injections?", "botox", "crypto(?:-?actifs?|monnaies?)?", "bitcoin", "pronostics?", "sachets? de nicotine", "snus"]),
};

const FR_WORDS = /(?<![\p{L}])(?:le|la|les|des|du|de|et|est|pour|avec|votre|vos|nous|une|un|sur|dans|qui|que|pas|plus)(?![\p{L}])/giu;
const EN_WORDS = /(?<![\p{L}])(?:the|and|for|with|your|you|our|we|is|are|this|that|on|in|of|to|get|now)(?![\p{L}])/giu;

/** Part de mots-outils français (0 à 1) ; null si le texte est trop court pour juger. */
export function frenchShare(text: string): number | null {
  const fr = (text.match(FR_WORDS) ?? []).length;
  const en = (text.match(EN_WORDS) ?? []).length;
  return fr + en < 4 ? null : fr / (fr + en);
}

function found(re: RegExp, text: string): string[] {
  re.lastIndex = 0;
  const out = new Set<string>();
  for (const m of text.matchAll(re)) out.add(m[0].toLowerCase());
  return [...out];
}

const ruleRef = (region: string, id: string) => {
  const r = adRegion(region)?.rules.find((x) => x.id === id);
  return r ? { id: r.id, topic: r.topic, source: r.source, confidence: r.confidence } : undefined;
};

/** Vérifie une annonce pour chaque région demandée (codes de adRules.ts). */
export function checkAd(text: string, regions: string[], opts: AdOptions = {}): AdFinding[] {
  const out: AdFinding[] = [];
  const add = (region: string, code: string, level: AdFinding["level"], message: T2, matches: string[], ruleId?: string) =>
    out.push({ region, code, level, message, matches, rule: ruleId ? ruleRef(region, ruleId) : undefined });

  const green = found(PATTERNS.green, text);
  const offset = found(PATTERNS.offset, text);
  const superl = found(PATTERNS.superlative, text);
  const guarantee = found(PATTERNS.guarantee, text);
  const kids = found(PATTERNS.children, text);
  const alcohol = found(PATTERNS.alcohol, text);
  const gambling = found(PATTERNS.gambling, text);
  const health = found(PATTERNS.health, text);
  const reviews = found(PATTERNS.reviews, text);
  const tags = found(PATTERNS.sponsorTags, text);
  const share = frenchShare(text);
  const children = opts.children || kids.length > 0;

  for (const region of regions) {
    // Langue
    if ((region === "CA-QC" || region === "FR") && share !== null && share < 0.35) {
      add(region, "language_missing_french", "high",
        region === "CA-QC"
          ? { fr: "Le texte semble en anglais : au Québec, la publicité doit être offerte en français.", en: "The text looks English: in Quebec, the ad must be offered in French." }
          : { fr: "Le texte semble en anglais : en France, la publicité doit être en français.", en: "The text looks English: in France, the ad must be in French." },
        [], region === "CA-QC" ? "qc_french" : "fr_toubon");
    }
    // Enfants
    if (children) {
      const level = region === "CA-QC" || region === "BR" ? "high" : "medium";
      const msg: Record<string, T2> = {
        "CA-QC": { fr: "Publicité qui peut viser des enfants : interdite aux moins de 13 ans au Québec, sauf exceptions.", en: "Ad that may target children: banned for under-13s in Quebec, with exceptions." },
        BR: { fr: "Publicité qui peut viser des enfants : jugée abusive au Brésil (moins de 12 ans).", en: "Ad that may target children: deemed abusive in Brazil (under 12)." },
        EU: { fr: "Si l'annonce vise des mineurs sur une plateforme, aucun ciblage par profilage.", en: "If the ad targets minors on a platform, no profiling-based targeting." },
        CN: { fr: "Pour des mineurs : pas de santé, cosmétiques, alcool ni soins esthétiques.", en: "For minors: no health, cosmetics, alcohol or beauty treatments." },
      };
      const ruleId = { "CA-QC": "qc_children", BR: "br_children", EU: "eu_dsa", CN: "cn_minors" }[region];
      if (msg[region]) add(region, "children", level, msg[region], kids, ruleId);
    }
    // Allégations vertes
    if (green.length || offset.length) {
      const msg: Record<string, [AdFinding["level"], T2, string]> = {
        EU: ["high", { fr: "Allégation verte générique ou fondée sur la compensation : interdite dans l'UE depuis le 27 sept. 2026 sans performance reconnue.", en: "Generic or offset-based green claim: banned in the EU since Sept. 27, 2026 without recognized performance." }, "eu_green"],
        FR: ["high", { fr: "Allégation verte : mêmes règles qu'en Union européenne (directive 2024/825).", en: "Green claim: same rules as the EU (Directive 2024/825)." }, "eu_green"],
        CA: ["high", { fr: "Allégation verte : il faut une épreuve (produit) ou une justification (entreprise) suffisante et appropriée.", en: "Green claim: needs adequate and proper testing (product) or substantiation (business)." }, "ca_green"],
        "CA-QC": ["high", { fr: "Allégation verte : la Loi sur la concurrence s'applique au Québec ; gardez vos preuves.", en: "Green claim: the Competition Act applies in Quebec; keep your evidence." }, ""],
        US: ["medium", { fr: "Allégation verte générale : précisez l'avantage réel ; preuve scientifique pour la compensation.", en: "General green claim: state the specific benefit; scientific evidence for offsets." }, "us_green"],
        AU: ["medium", { fr: "Allégation verte : preuves et termes précis exigés par l'ACCC.", en: "Green claim: the ACCC expects evidence and precise terms." }, "au_green"],
      };
      const m = msg[region];
      if (m) add(region, "green_claim", m[0], m[1], [...green, ...offset], m[2] || undefined);
    }
    // Superlatifs
    if (superl.length) {
      if (region === "CN") add(region, "superlative", "high", { fr: "Superlatif interdit en Chine (« le meilleur », « le plus », « no 1 »).", en: "Superlative banned in China (« the best », « the most », « #1 »)." }, superl, "cn_superlatives");
      else if (["CA", "CA-QC", "US", "AU", "JP", "EU", "FR"].includes(region))
        add(region, "superlative", "medium", { fr: "Superlatif : gardez la preuve qui le justifie, sinon il peut être trompeur.", en: "Superlative: keep the evidence behind it, or it may be misleading." }, superl,
          region === "CA" ? "ca_misleading" : region === "JP" ? "jp_misleading" : region === "AU" ? "au_green" : undefined);
    }
    if (guarantee.length && region !== "CN" && ["CA", "CA-QC", "US", "AU", "EU", "FR"].includes(region))
      add(region, "guarantee", "low", { fr: "« Garanti » ou « 100 % » : précisez ce qui est garanti et à quelles conditions.", en: "« Guaranteed » or « 100% »: say what is guaranteed and on what terms." }, guarantee, region === "CA" ? "ca_misleading" : undefined);
    // Santé
    if (health.length) {
      if (region === "CN") add(region, "health_claim", "high", { fr: "Allégation de santé : approbation avant diffusion et pas de garantie d'efficacité en Chine.", en: "Health claim: approval before publication and no efficacy guarantee in China." }, health, "cn_review");
      else add(region, "health_claim", "medium", { fr: "Allégation de santé : souvent encadrée (produits de santé, publicité trompeuse) ; vérifiez la règle du secteur.", en: "Health claim: often regulated (health products, misleading ads); check the sector rule." }, health);
    }
    // Alcool, jeux d'argent
    if (alcohol.length) {
      if (region === "FR") add(region, "alcohol", "high", { fr: "Alcool : seulement des informations objectives et la mention « L'abus d'alcool est dangereux pour la santé » (loi Évin).", en: "Alcohol: objective facts only and « L'abus d'alcool est dangereux pour la santé » (Évin law)." }, alcohol, "fr_evin");
      if (region === "AE" || region === "SA") add(region, "alcohol", "high", { fr: "Promotion d'alcool : contraire aux règles locales.", en: "Alcohol promotion: against local rules." }, alcohol, region === "AE" ? "ae_permit" : "sa_mawthooq");
    }
    if (gambling.length && (region === "AE" || region === "SA"))
      add(region, "gambling", "high", { fr: "Jeux d'argent : promotion contraire aux règles locales.", en: "Gambling: promotion against local rules." }, gambling, region === "AE" ? "ae_permit" : "sa_mawthooq");
    // Contenu payé
    if (opts.paid) {
      if (region === "FR" && !found(PATTERNS.frDisclosure, text).length)
        add(region, "paid_disclosure", "high", { fr: "Contenu payé sans la mention « Publicité » ou « Collaboration commerciale ».", en: "Paid content without « Publicité » or « Collaboration commerciale »." }, [], "fr_influence");
      else if (region !== "FR" && !tags.length && ["US", "CA", "CA-QC", "JP", "EU", "AU"].includes(region))
        add(region, "paid_disclosure", region === "US" || region === "JP" ? "high" : "medium", { fr: "Contenu payé : ajoutez une mention claire et visible (ex. « Publicité », « #ad », « Sponsored »).", en: "Paid content: add a clear, visible label (e.g. « Ad », « #ad », « Sponsored »)." }, [], region === "US" ? "us_endorsements" : region === "JP" ? "jp_misleading" : undefined);
      if (region === "AE") add(region, "paid_disclosure", "high", { fr: "Promotion sur les réseaux sociaux : permis d'annonceur du Conseil des médias requis.", en: "Social media promotion: Media Council advertiser permit required." }, [], "ae_permit");
      if (region === "SA") add(region, "paid_disclosure", "high", { fr: "Créateur payé : licence Mawthooq de la GCAM requise.", en: "Paid creator: GCAM Mawthooq licence required." }, [], "sa_mawthooq");
    }
    if (region === "FR") {
      if (opts.retouched && !found(PATTERNS.frRetouch, text).length)
        add(region, "retouched_image", "high", { fr: "Visage ou silhouette retouchés ou créés par IA : mention « Image retouchée » ou « Image virtuelle ».", en: "Edited or AI face or body: « Image retouchée » or « Image virtuelle » label." }, [], "fr_influence");
      const banned = found(PATTERNS.frBanned, text);
      if (opts.paid && banned.length)
        add(region, "banned_influence", "high", { fr: "Sujet interdit en promotion par influenceur en France (chirurgie esthétique, crypto-actifs, pronostics, nicotine…).", en: "Topic banned from influencer promotion in France (cosmetic surgery, crypto-assets, betting tips, nicotine…)." }, banned, "fr_influence");
    }
    if (reviews.length && region === "US")
      add(region, "reviews", "low", { fr: "Avis ou témoignages : ils doivent être réels, non achetés et non filtrés.", en: "Reviews or testimonials: they must be real, not bought and not filtered." }, reviews, "us_endorsements");
  }
  const order = { high: 0, medium: 1, low: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
