/**
 * NOXEL NEXUS — réputation numérique, première version (v3).
 *
 * Ce que le site lui-même dit de l'entreprise : nom, adresse et téléphone cohérents,
 * courriel sur son propre domaine, profils sociaux liés et cohérents avec les données
 * structurées, fiche Google et source d'avis liées. Gratuit : NEXUS lit l'accueil et
 * au plus 2 pages (contact, à propos), rien n'est gardé.
 *
 * Pas encore vérifié (il faudrait une source externe, souvent payante) : présence dans
 * les annuaires, avis négatifs sans réponse, liens douteux, fausses informations et
 * usurpation de marque. Ces points sont listés comme « à venir », jamais devinés.
 */
import { anchors, visibleText, type TrustStatus } from "./trust";
import { FetchRefused, safeFetch } from "./safeFetch";

type T2 = { fr: string; en: string };

export type RepCheck = { code: string; status: TrustStatus; weight: number; label: T2; detail: T2; evidence: string[] };
export type RepReport = { site: string; score: number | null; checks: RepCheck[]; notYet: T2[]; pagesRead: string[]; disclaimer: T2 };

const L = (fr: string, en: string): T2 => ({ fr, en });

export const REPUTATION_DISCLAIMER = L(
  "Vérification technique de ce que le site dit de l'entreprise. Les avis, les annuaires et les mentions ailleurs sur le Web ne sont pas encore vérifiés.",
  "Technical check of what the site says about the business. Reviews, directories and mentions elsewhere on the Web are not checked yet."
);

export const REPUTATION_NOT_YET: T2[] = [
  L("Présence et cohérence dans les annuaires", "Presence and consistency in directories"),
  L("Avis négatifs sans réponse", "Negative reviews with no reply"),
  L("Liens douteux vers le site", "Dubious links to the site"),
  L("Fausses informations publiées ailleurs", "False information published elsewhere"),
  L("Usurpation de marque", "Brand impersonation"),
];

const SOCIAL: [string, RegExp][] = [
  ["Facebook", /^https?:\/\/(?:www\.|m\.)?facebook\.com\/(?!sharer|share|dialog|plugins|tr\b)([^/?#]+)/i],
  ["Instagram", /^https?:\/\/(?:www\.)?instagram\.com\/([^/?#]+)/i],
  ["LinkedIn", /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in|school)\/([^/?#]+)/i],
  ["X", /^https?:\/\/(?:www\.)?(?:twitter|x)\.com\/(?!intent|share|home)([^/?#]+)/i],
  ["TikTok", /^https?:\/\/(?:www\.)?tiktok\.com\/@([^/?#]+)/i],
  ["YouTube", /^https?:\/\/(?:www\.)?youtube\.com\/(?:@|c\/|channel\/|user\/)([^/?#]+)/i],
  ["Pinterest", /^https?:\/\/(?:www\.|[a-z]{2}\.)?pinterest\.[a-z.]+\/([^/?#]+)/i],
];

const GBP = /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|g\.page\/|goo\.gl\/maps|business\.google\.com/i;
const REVIEWS = /trustpilot\.|yelp\.|g\.page\/r\/|search\.google\.com\/local\/writereview|facebook\.com\/[^/]+\/reviews|houzz\.|pagesjaunes|yellowpages/i;
const FREE_MAIL = /@(?:gmail|hotmail|outlook|live|yahoo|videotron|sympatico|icloud|aol|proton(?:mail)?)\.[a-z.]+$/i;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const uniq = <T,>(a: T[]) => [...new Set(a)];

/** Téléphones du site : liens tel: et numéros nord-américains écrits, ramenés à 10 chiffres. */
export function phonesOf(html: string, text: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/href\s*=\s*["']tel:([^"']+)["']/gi)) out.push(m[1]);
  for (const m of text.matchAll(/(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g)) out.push(m[0]);
  return uniq(out.map((p) => p.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")).filter((p) => p.length === 10));
}

/** Codes postaux canadiens écrits sur le site, normalisés (A1A1A1). */
export function postalsOf(text: string): string[] {
  return uniq([...text.matchAll(/\b([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])[ -]?(\d[ABCEGHJ-NPRSTV-Z]\d)\b/gi)].map((m) => (m[1] + m[2]).toUpperCase()));
}

export type RepPage = { url: string; html: string };

export function reputationFrom(site: string, pages: RepPage[]): RepReport {
  const read = pages.map((p) => ({ ...p, text: visibleText(p.html), links: anchors(p.html, p.url) }));
  const allHtml = read.map((p) => p.html).join("\n");
  const allText = read.map((p) => p.text).join(" \n ");
  const allLinks = read.flatMap((p) => p.links);
  const host = (() => {
    try {
      return new URL(pages[0]?.url ?? site).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();
  const ld = [...allHtml.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
  const checks: RepCheck[] = [];
  const add = (code: string, weight: number, status: TrustStatus, label: T2, detail: T2, evidence: (string | null | undefined)[] = []) =>
    checks.push({ code, weight, status, label, detail, evidence: uniq(evidence.filter((e): e is string => !!e)).slice(0, 4) });

  // 1. Nom de l'entreprise cohérent (titre, og:site_name, JSON-LD, ©)
  const names = uniq(
    [
      ld.match(/"@type"\s*:\s*"(?:Organization|LocalBusiness|[A-Za-z]+Business|Store|ProfessionalService)"[\s\S]{0,400}?"name"\s*:\s*"([^"]{2,80})"/)?.[1],
      allHtml.match(/<meta\b[^>]*property\s*=\s*["']og:site_name["'][^>]*content\s*=\s*["']([^"']{2,80})["']/i)?.[1],
      allText.match(/©\s*(?:\d{4}\s*[-–]?\s*(?:\d{4})?\s*)?([A-ZÀ-Ý][^.|·\n]{1,50}?)(?:\s*[.|·]|\s+(?:tous|all)\b|$)/)?.[1],
    ].filter((n): n is string => !!n && n.trim().length > 1).map((n) => n.trim())
  );
  const nameKeys = uniq(names.map(norm).filter(Boolean));
  // Cohérent si chaque nom trouvé contient l'autre (« Toitures Bélanger » et « Toitures Bélanger inc. »)
  const nameOk = nameKeys.length > 0 && nameKeys.every((k) => nameKeys.every((o) => o === k || o.includes(k) || k.includes(o)));
  add(
    "name",
    15,
    !names.length ? "warn" : nameOk ? "ok" : "warn",
    L("Nom de l'entreprise cohérent", "Consistent business name"),
    !names.length
      ? L("Le nom de l'entreprise n'est déclaré ni dans les données structurées, ni dans og:site_name, ni dans le pied de page.", "The business name is not declared in structured data, og:site_name or the footer.")
      : nameOk
        ? L("Le même nom revient partout sur le site.", "The same name is used across the site.")
        : L("Le site utilise plusieurs noms différents : gardez le même partout, comme sur votre fiche Google.", "The site uses several different names: keep the same one everywhere, as on your Google profile."),
    names
  );

  // 2. Téléphone et adresse cohérents
  const phones = phonesOf(allHtml, allText);
  const postals = postalsOf(allText);
  // Deux numéros peuvent être normaux (réservations, bureau) ; plus de deux, ou deux codes postaux, méritent une vérification
  const napStatus: TrustStatus = phones.length > 2 || postals.length > 1 ? "warn" : phones.length || postals.length ? "ok" : "na";
  add(
    "nap",
    20,
    napStatus,
    L("Adresse et téléphone cohérents", "Consistent address and phone"),
    napStatus === "na"
      ? L("Aucun téléphone ni code postal trouvé sur le site : rien à comparer.", "No phone or postal code found on the site: nothing to compare.")
      : napStatus === "ok"
        ? phones.length === 2
          ? L("Deux numéros sur le site : si chacun a son rôle (réservations, bureau), dites-le, et gardez les mêmes sur votre fiche Google et dans les annuaires.", "Two phone numbers on the site: if each has its role (bookings, office), say so, and keep the same ones on your Google profile and in directories.")
          : L("Un seul téléphone et une seule adresse sur le site : gardez-les identiques sur votre fiche Google et dans les annuaires.", "One phone and one address on the site: keep them identical on your Google profile and in directories.")
        : L("Plusieurs téléphones ou codes postaux différents : vérifiez lesquels sont à jour et corrigez les autres.", "Several different phones or postal codes: check which are current and fix the others."),
    [...phones.map((p) => `${p.slice(0, 3)} ${p.slice(3, 6)}-${p.slice(6)}`), ...postals]
  );

  // 3. Courriel sur son propre domaine
  const emails = uniq([...allHtml.matchAll(/mailto:([^"'?\s]+)/gi), ...allText.matchAll(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)].map((m) => (m[1] ?? m[0]).toLowerCase()));
  const own = emails.filter((e) => host && e.endsWith(`@${host}`));
  const free = emails.filter((e) => FREE_MAIL.test(e));
  add(
    "email",
    10,
    !emails.length ? "na" : own.length ? "ok" : free.length ? "warn" : "ok",
    L("Courriel professionnel", "Professional email"),
    !emails.length
      ? L("Aucun courriel affiché.", "No email shown.")
      : own.length
        ? L("Le courriel est sur le domaine du site.", "The email is on the site's own domain.")
        : free.length
          ? L("Le courriel affiché est une adresse gratuite (Gmail, Hotmail…) : une adresse sur votre domaine inspire plus confiance.", "The email shown is a free address (Gmail, Hotmail…): an address on your domain builds more trust.")
          : L("Le courriel est sur un autre domaine que le site.", "The email is on another domain than the site."),
    emails.slice(0, 3)
  );

  // 4. Profils sociaux liés depuis le site
  const social = new Map<string, string>();
  for (const a of allLinks) {
    for (const [name, re] of SOCIAL) {
      const m = a.href.match(re);
      if (m && !social.has(name)) social.set(name, m[1].replace(/^@/, ""));
    }
  }
  add(
    "social",
    20,
    social.size >= 2 ? "ok" : social.size === 1 ? "warn" : "fail",
    L("Profils sociaux liés", "Linked social profiles"),
    social.size >= 2
      ? L("Le site mène à vos profils sociaux.", "The site links to your social profiles.")
      : social.size === 1
        ? L("Un seul profil social lié : ajoutez ceux que vous tenez à jour.", "Only one social profile linked: add the ones you keep up to date.")
        : L("Aucun profil social lié depuis le site : le visiteur ne peut pas vérifier que l'entreprise est active.", "No social profile linked from the site: visitors cannot check that the business is active."),
    [...social.entries()].map(([n, h]) => `${n} : ${h}`)
  );

  // 5. Données structurées sameAs cohérentes avec les liens
  const sameAs = uniq([...ld.matchAll(/"sameAs"\s*:\s*(\[[\s\S]*?\]|"[^"]*")/g)].flatMap((m) => m[1].match(/https?:\/\/[^"\s,\]]+/g) ?? []));
  const sameAsNets = new Set(sameAs.flatMap((u) => SOCIAL.filter(([, re]) => re.test(u)).map(([n]) => n)));
  const missingInLd = [...social.keys()].filter((n) => !sameAsNets.has(n));
  add(
    "same_as",
    15,
    !social.size && !sameAs.length ? "na" : !sameAs.length ? "warn" : missingInLd.length ? "warn" : "ok",
    L("Profils déclarés aux moteurs (sameAs)", "Profiles declared to search engines (sameAs)"),
    !social.size && !sameAs.length
      ? L("Aucun profil à déclarer.", "No profile to declare.")
      : !sameAs.length
        ? L("Ajoutez vos profils dans les données structurées (sameAs) : Google et les IA relient alors le site à vos profils.", "Add your profiles to structured data (sameAs): Google and AI tools then link the site to your profiles.")
        : missingInLd.length
          ? L("Certains profils liés sur le site manquent dans sameAs.", "Some profiles linked on the site are missing from sameAs.")
          : L("Les profils liés sont aussi déclarés dans sameAs.", "Linked profiles are also declared in sameAs."),
    missingInLd.length ? missingInLd.map((n) => `sameAs : ${n} ?`) : sameAs.slice(0, 3)
  );

  // 6. Même identifiant sur les réseaux
  const handles = uniq([...social.values()].map((h) => norm(h)).filter((h) => h.length > 2));
  add(
    "handles",
    5,
    social.size < 2 ? "na" : handles.length === 1 ? "ok" : "warn",
    L("Même identifiant sur les réseaux", "Same handle across networks"),
    social.size < 2
      ? L("Moins de deux profils : rien à comparer.", "Fewer than two profiles: nothing to compare.")
      : handles.length === 1
        ? L("Le même identifiant sur chaque réseau : facile à retrouver.", "The same handle on every network: easy to find.")
        : L("Des identifiants différents d'un réseau à l'autre : c'est permis, mais un identifiant unique est plus facile à retrouver et plus difficile à imiter.", "Different handles from one network to another: allowed, but one handle is easier to find and harder to imitate."),
    [...social.values()].slice(0, 4)
  );

  // 7. Fiche Google et source d'avis liées
  const gbp = allLinks.find((a) => GBP.test(a.href));
  const reviews = allLinks.find((a) => REVIEWS.test(a.href));
  add(
    "reviews_link",
    15,
    gbp || reviews ? "ok" : "warn",
    L("Fiche Google ou avis liés", "Google profile or reviews linked"),
    gbp || reviews
      ? L("Le site mène à votre fiche Google ou à vos avis.", "The site links to your Google profile or reviews.")
      : L("Liez votre fiche Google ou vos avis : le visiteur peut vérifier votre réputation lui-même.", "Link your Google profile or reviews: visitors can check your reputation themselves."),
    [gbp?.href.slice(0, 80), reviews?.href.slice(0, 80)]
  );

  const scored = checks.filter((c) => c.status !== "na");
  const total = scored.reduce((s, c) => s + c.weight, 0);
  const got = scored.reduce((s, c) => s + (c.status === "ok" ? c.weight : c.status === "warn" ? c.weight / 2 : 0), 0);
  return {
    site,
    score: total ? Math.round((got / total) * 100) : null,
    checks,
    notYet: REPUTATION_NOT_YET,
    pagesRead: pages.map((p) => p.url),
    disclaimer: REPUTATION_DISCLAIMER,
  };
}

/** Accueil, puis la page contact et la page à propos si le site les lie. */
export async function runReputationCheck(url: string): Promise<RepReport> {
  const first = await safeFetch(url);
  if (first.status >= 400 || !/html/i.test(first.contentType)) throw new FetchRefused("The page could not be read");
  const origin = new URL(first.url).origin;
  const links = anchors(first.body, first.url).filter((a) => a.href.startsWith(origin));
  const pick = uniq(
    [
      links.find((a) => /contact|nous joindre|joindre/i.test(a.text) || /\/(?:contact|nous-joindre)/i.test(a.href)),
      links.find((a) => /à propos|a propos|qui sommes|about/i.test(a.text) || /\/(?:about|a-propos|qui-sommes-nous)/i.test(a.href)),
    ]
      .filter((a): a is { href: string; text: string } => !!a)
      .map((a) => a.href.split("#")[0])
      .filter((h) => h !== first.url)
  ).slice(0, 2);
  const more = await Promise.all(
    pick.map(async (u) => {
      try {
        const p = await safeFetch(u);
        return p.status < 400 && /html/i.test(p.contentType) ? { url: p.url, html: p.body } : null;
      } catch {
        return null;
      }
    })
  );
  return reputationFrom(url, [{ url: first.url, html: first.body }, ...more.filter((p): p is RepPage => !!p)]);
}
