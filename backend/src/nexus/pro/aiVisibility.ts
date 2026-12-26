/**
 * NOXEL NEXUS — visibilité dans les moteurs d'IA (idée 11 de la v3).
 *
 * Vérification technique, sans appel payant : est-ce que les robots des moteurs
 * d'IA peuvent lire le site, est-ce que chaque langue est déclarée et indexable,
 * est-ce que l'entreprise est décrite en données structurées. Aucune garantie
 * d'être cité par un moteur d'IA : on vérifie ce qui l'aide à lire le site.
 */
import type { BilingualReport } from "../bilingualCheck";
import { isBlockedFor } from "../robots";
import { safeFetch } from "../safeFetch";

type T2 = { fr: string; en: string };

/** Robots de recherche des moteurs d'IA : bloqués, le site ne peut pas être cité. */
export const AI_SEARCH_BOTS = ["OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User"];
/** Robots d'entraînement : les bloquer est un choix légitime, signalé à titre d'information. */
export const AI_TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "CCBot"];

export type AiCheck = {
  code: string;
  ok: boolean;
  weight: number;
  label: T2;
  detail: T2;
};

export type AiVisibility = {
  score: number;
  checks: AiCheck[];
  blockedSearchBots: string[];
  blockedTrainingBots: string[];
  disclaimer: T2;
};

export type AiInput = {
  robotsText: string | null;
  llmsTxt: boolean;
  /** Types JSON-LD trouvés sur l'accueil (Organization, LocalBusiness…). */
  jsonLdTypes: string[];
  jsonLdHasPlace: boolean;
  report: Pick<BilingualReport, "pages" | "summary" | "issues">;
};

const ORG_TYPES = /^(Organization|LocalBusiness|Corporation|ProfessionalService|Store|Restaurant|[A-Za-z]+Business|[A-Za-z]+Store)$/;

/** Types JSON-LD et présence d'une adresse ou zone desservie, lus dans le HTML. */
export function readJsonLd(html: string): { types: string[]; hasPlace: boolean } {
  const types = new Set<string>();
  let hasPlace = false;
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let data: unknown;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const walk = (v: unknown, depth: number) => {
      if (depth > 6 || !v || typeof v !== "object") return;
      if (Array.isArray(v)) return v.forEach((x) => walk(x, depth + 1));
      const o = v as Record<string, unknown>;
      const t = o["@type"];
      for (const x of Array.isArray(t) ? t : [t]) if (typeof x === "string") types.add(x);
      if (o.address || o.areaServed) hasPlace = true;
      for (const k of Object.keys(o)) if (k !== "@context") walk(o[k], depth + 1);
    };
    walk(data, 0);
  }
  return { types: [...types], hasPlace };
}

export function aiVisibilityFrom(input: AiInput): AiVisibility {
  const robots = input.robotsText ?? "";
  const blockedSearchBots = AI_SEARCH_BOTS.filter((b) => isBlockedFor(robots, b));
  const blockedTrainingBots = AI_TRAINING_BOTS.filter((b) => isBlockedFor(robots, b));
  const codes = new Set(input.report.issues.map((i) => i.code));
  const pages = input.report.pages;
  const hasOrg = input.jsonLdTypes.some((t) => ORG_TYPES.test(t));
  const langs = (input.report.summary.frenchPages > 0 ? 1 : 0) + (input.report.summary.englishPages > 0 ? 1 : 0);

  const checks: AiCheck[] = [
    {
      code: "ai_search_bots",
      ok: blockedSearchBots.length === 0,
      weight: 30,
      label: { fr: "Robots de recherche des IA autorisés", en: "AI search bots allowed" },
      detail: blockedSearchBots.length
        ? { fr: `robots.txt bloque ${blockedSearchBots.join(", ")} : ces moteurs ne peuvent pas lire ni citer vos pages.`, en: `robots.txt blocks ${blockedSearchBots.join(", ")}: these engines cannot read or cite your pages.` }
        : { fr: "ChatGPT, Claude et Perplexity peuvent lire vos pages pour répondre aux questions.", en: "ChatGPT, Claude and Perplexity can read your pages to answer questions." },
    },
    {
      code: "indexable_languages",
      ok: !pages.some((p) => p.noindex || p.robotsBlocked),
      weight: 20,
      label: { fr: "Chaque langue est lisible par les robots", en: "Every language can be read by bots" },
      detail: pages.some((p) => p.noindex || p.robotsBlocked)
        ? { fr: "Une page au moins est en noindex ou bloquée : elle n'existe pas pour les moteurs.", en: "At least one page is noindex or blocked: it does not exist for engines." }
        : { fr: "Aucune page analysée n'est cachée aux moteurs.", en: "No checked page is hidden from engines." },
    },
    {
      code: "declared_languages",
      ok: !codes.has("missing_html_lang") && !codes.has("wrong_html_lang") && !codes.has("no_hreflang"),
      weight: 20,
      label: { fr: "Langues déclarées (lang et hreflang)", en: "Languages declared (lang and hreflang)" },
      detail: { fr: "Les moteurs d'IA répondent dans la langue de la question : ils doivent savoir quelle page est en quelle langue.", en: "AI engines answer in the question's language: they need to know which page is in which language." },
    },
    {
      code: "both_languages",
      ok: langs >= 2,
      weight: 10,
      label: { fr: "Contenu en français et en anglais", en: "Content in French and English" },
      detail: langs >= 2
        ? { fr: "Une question posée en français ou en anglais peut trouver votre réponse.", en: "A question asked in French or English can find your answer." }
        : { fr: "Une seule langue trouvée : les questions dans l'autre langue vous trouveront moins.", en: "Only one language found: questions in the other language will find you less." },
    },
    {
      code: "structured_data",
      ok: hasOrg && input.jsonLdHasPlace,
      weight: 15,
      label: { fr: "Entreprise décrite en données structurées", en: "Business described in structured data" },
      detail: hasOrg
        ? input.jsonLdHasPlace
          ? { fr: "Nom, type et lieu de l'entreprise sont lisibles par les moteurs.", en: "Business name, type and place are machine-readable." }
          : { fr: "Données Organization trouvées, sans adresse ni zone desservie : ajoutez address ou areaServed.", en: "Organization data found, with no address or service area: add address or areaServed." }
        : { fr: "Aucune donnée Organization ou LocalBusiness sur l'accueil.", en: "No Organization or LocalBusiness data on the home page." },
    },
    {
      code: "llms_txt",
      ok: input.llmsTxt,
      weight: 5,
      label: { fr: "Fichier llms.txt", en: "llms.txt file" },
      detail: input.llmsTxt
        ? { fr: "Un résumé du site pour les IA est publié à /llms.txt.", en: "A site summary for AI is published at /llms.txt." }
        : { fr: "Pas de /llms.txt. C'est une convention récente, pas une norme : utile, sans plus.", en: "No /llms.txt. It is a recent convention, not a standard: useful, nothing more." },
    },
  ];
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const score = Math.round((checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0) / total) * 100);
  return {
    score,
    checks,
    blockedSearchBots,
    blockedTrainingBots,
    disclaimer: {
      fr: "Vérification technique de ce qui aide les moteurs d'IA à lire votre site. Aucune garantie d'être cité.",
      en: "Technical check of what helps AI engines read your site. No guarantee of being cited.",
    },
  };
}

/** Lit robots.txt, llms.txt et l'accueil, puis calcule la visibilité IA. */
export async function runAiVisibility(report: BilingualReport): Promise<AiVisibility> {
  const origin = new URL(report.site).origin;
  const get = async (url: string) => {
    try {
      return await safeFetch(url);
    } catch {
      return null;
    }
  };
  const [robots, llms, home] = await Promise.all([get(`${origin}/robots.txt`), get(`${origin}/llms.txt`), get(report.site)]);
  const robotsText = robots && robots.status < 400 && /text\/plain/i.test(robots.contentType) ? robots.body : null;
  const llmsTxt = !!llms && llms.status < 400 && /text\/(plain|markdown)/i.test(llms.contentType) && llms.body.trim().length > 20;
  const ld = home && home.status < 400 ? readJsonLd(home.body) : { types: [], hasPlace: false };
  return aiVisibilityFrom({ robotsText, llmsTxt, jsonLdTypes: ld.types, jsonLdHasPlace: ld.hasPlace, report });
}
