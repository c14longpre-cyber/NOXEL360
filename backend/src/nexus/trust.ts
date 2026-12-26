/**
 * NOXEL NEXUS — normes commerciales et confiance (v3).
 *
 * Est-ce que le site est clair, crédible et rassurant pour le visiteur ? NEXUS lit
 * l'accueil et au plus 5 pages utiles du même site (contact, à propos, retours,
 * conditions, livraison), puis fait 15 vérifications techniques. Rien n'est gardé,
 * aucun service payant n'est appelé. Ce n'est pas un avis juridique : NEXUS repère
 * ce qui est écrit (ou absent) dans les pages lues, il ne juge pas si c'est vrai.
 */
import { decodeEntities } from "./htmlScan";
import { FetchRefused, safeFetch } from "./safeFetch";
import { checkAd, type AdFinding } from "./core/adCheck";
import { adRegion } from "./core/adRules";

type T2 = { fr: string; en: string };

export type TrustStatus = "ok" | "warn" | "fail" | "na";

export type TrustCheck = {
  code: string;
  status: TrustStatus;
  weight: number;
  label: T2;
  detail: T2;
  /** Ce que NEXUS a trouvé (extraits courts), pour que l'utilisateur vérifie. */
  evidence: string[];
};

export type TrustPage = { url: string; html: string };

export type TrustInput = {
  /** Adresse demandée et adresse finale de l'accueil. */
  site: string;
  finalUrl: string;
  headers: Record<string, string | string[] | undefined>;
  /** Accueil en premier. */
  pages: TrustPage[];
  /** Texte de la publicité qui mène à l'accueil (facultatif). */
  adText?: string;
  /** Régions publicitaires (adRules) où vérifier le texte de l'accueil (facultatif). */
  adRegions?: string[];
};

export type TrustReport = {
  site: string;
  score: number;
  isShop: boolean;
  checks: TrustCheck[];
  pagesRead: string[];
  disclaimer: T2;
  /** Normes publicitaires appliquées au texte de l'accueil, si des régions sont données. */
  adFindings?: AdFinding[];
  /** Éléments repérés sur les pages lues (radar, comparateur par secteur, planificateur de preuves). */
  elements: Record<ElementCode, boolean>;
  /** Pages utiles trouvées, pour le dossier de confiance. */
  found: Partial<Record<"privacy" | "terms" | "refund" | "contact" | "about" | "reviews", string>>;
};

/** Éléments qui rassurent ou font agir le visiteur, repérés par des mots (jamais jugés vrais ou faux). */
export const ELEMENT_CODES = [
  "for_who",
  "proof",
  "indicative_price",
  "cta_after_benefits",
  "faq",
  "process",
  "guarantee",
  "testimonials",
  "certification",
  "experience",
  "portfolio",
  "demo",
  "hours",
  "menu",
  "team",
  "contact_form",
  "returns",
  "delivery_time",
] as const;
export type ElementCode = (typeof ELEMENT_CODES)[number];

const EL: Partial<Record<ElementCode, RegExp>> = {
  for_who: /pour qui|à qui s['’]adresse|id[ée]al pour|con[çc]u pour (?:les|vous)|notre client[èe]le|who (?:it['’]s|this is) for|built for|perfect for|ideal for/i,
  proof: /[ée]tudes? de cas|case stud|avant\s*\/\s*apr[èe]s|before\s*\/\s*after|r[ée]sultats? (?:obtenus|concrets|clients)|\+\s?\d+\s?%|\d+\s?% de (?:plus|moins)|\d+\s+(?:clients|projets|r[ée]alisations|installations)\b|\d+\s+(?:clients|projects|customers) (?:served|helped)/i,
  faq: /\bFAQ\b|foire aux questions|questions fr[ée]quentes|frequently asked/i,
  process: /comment (?:ça|ca|cela) (?:fonctionne|marche)|notre (?:processus|démarche|méthode)|les [ée]tapes|[ée]tape\s?1|how it works|our process|step\s?1/i,
  testimonials: /t[ée]moignages?|ce que (?:nos|les) clients|avis (?:de nos )?clients|testimonials?|reviews?\b|what (?:our )?clients say/i,
  certification: /certifi[ée]e?s?(?![a-z])|certified|certification (?:de|du|des|en|iso)|accr[ée]dit[ée]|licence (?:rbq|n[°o]|no\.?|#|num[ée]ro|d['’]entrepreneur|professionnelle)|licen[cs]ed|\bRBQ\b|membre (?:de|du|des)|member of|ordre des|\bISO\s?\d/i,
  experience: /depuis\s+(?:19|20)\d{2}|since\s+(?:19|20)\d{2}|\d+\s+ans d['’]exp[ée]rience|\d+\+?\s+years?/i,
  portfolio: /r[ée]alisations|portfolio|nos projets|galerie|our work|projects/i,
  demo: /d[ée]mo(?:nstration)?|essai gratuit|essayez gratuitement|free trial|try (?:it )?(?:for )?free/i,
  hours: /heures d['’]ouverture|horaires?|ouvert du|lundi\s*(?:au|[-–])|opening hours|hours:|mon\s*[-–]/i,
  menu: /\bmenu\b|table d['’]h[ôo]te|carte des vins|nos plats/i,
  team: /notre [ée]quipe|qui sommes|à propos de nous|our team|about us|meet the team/i,
  returns: /politique de retour|retours? et [ée]changes?|returns? policy|rembours/i,
};


export const TRUST_DISCLAIMER: T2 = {
  fr: "Vérification technique des pages lues, pas un avis juridique. NEXUS repère ce qui est écrit ou absent ; il ne vérifie pas si c'est vrai.",
  en: "Technical check of the pages read, not legal advice. NEXUS spots what is written or missing; it does not check whether it is true.",
};

export const MAX_EXTRA_PAGES = 5;
export const MAX_AD_TEXT = 1000;

// ── Lecture du HTML ─────────────────────────────────────────────────────────

/** Texte visible d'une page (sans scripts, styles ni SVG), espaces normalisés. */
export function visibleText(html: string): string {
  const body = (html.match(/<body\b[\s\S]*$/i)?.[0] ?? html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  return decodeEntities(body.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? "") : null;
}

export type Anchor = { href: string; text: string };

/** Liens de la page : adresse absolue et texte (ou aria-label, title). */
export function anchors(html: string, base: string): Anchor[] {
  const out: Anchor[] = [];
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const tag = `<a ${m[1]}>`;
    const raw = attr(tag, "href");
    if (!raw) continue;
    let href: string;
    try {
      href = new URL(raw, base).toString();
    } catch {
      continue;
    }
    const text = decodeEntities(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() || attr(tag, "aria-label") || attr(tag, "title") || "";
    out.push({ href, text });
  }
  return out;
}

/** Blocs JSON-LD bruts (texte), pour y chercher des types et des champs. */
function jsonLd(html: string): string {
  return [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
}

export type FormInfo = { fields: number; preChecked: boolean; privacy: boolean };

/** Formulaires : champs remplis par le visiteur, case cochée d'avance, mention de confidentialité. */
export function forms(html: string): FormInfo[] {
  const out: FormInfo[] = [];
  for (const m of html.matchAll(/<form\b[\s\S]*?<\/form>/gi)) {
    const f = m[0];
    // Formulaire de recherche du site : pas un formulaire de contact
    if (/role\s*=\s*["']search["']|type\s*=\s*["']search["']/i.test(f) && !/<textarea/i.test(f)) continue;
    let fields = 0;
    let preChecked = false;
    for (const t of f.match(/<(input|select|textarea)\b[^>]*>/gi) ?? []) {
      const type = (attr(t, "type") || "text").toLowerCase();
      if (/^<input/i.test(t) && ["hidden", "submit", "button", "reset", "image"].includes(type)) continue;
      fields++;
      if (type === "checkbox" && /\schecked(\s|=|>|\/)/i.test(t)) preChecked = true;
    }
    if (!fields) continue;
    const after = html.slice((m.index ?? 0) + f.length, (m.index ?? 0) + f.length + 600);
    const privacy = /confidentialit|privacy|renseignements personnels|données personnelles|personal (data|information)|loi 25/i.test(visibleText(f + after) + " " + f);
    out.push({ fields, preChecked, privacy });
  }
  return out;
}

// ── Motifs ──────────────────────────────────────────────────────────────────

const RE = {
  email: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
  phone: /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|\b0\d(?:[\s.]?\d{2}){4}\b/,
  postal: /\b[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d\b|\b[A-Z]{2}\s\d{5}(?:-\d{4})?\b/,
  street: /\b\d{1,6},?\s+(?:rue|boul\.?|boulevard|avenue|av\.|chemin|ch\.|rang|route|place|street|st\.|road|rd\.|ave\.?|drive|dr\.)\s/i,
  area: /zone desservie|zones? de service|nous desservons|secteurs? desservis?|nous (couvrons|servons)|service area|areas? we serve|we serve|serving (the )?[A-Z]/i,
  legal: /\b(?:inc\.?|ltée|limitée|ltd\.?|llc|s\.?a\.?s\.?|sarl|s\.e\.n\.c\.?|enr\.|corp\.?|gmbh)(?=[\s,.)]|$)|\bNEQ\b|num[ée]ro d['’]entreprise|\bSIRE[NT]\b|business number|\bBN\s?\d/i,
  price: /\$\s?\d[\d\s.,]*|\d[\d\s.,]*\s?\$|€\s?\d|\d[\d\s.,]*\s?€|\bCAD\s?\d|\d\s?CAD\b/,
  tax: /taxes?\s+(?:en sus|incluses?|applicables?|non incluses?|en plus)|plus taxes|\+\s?tx\b|\b(?:TPS|TVQ|TVH|TVA|GST|HST|QST|PST)\b|sales tax|tax(?:es)? (?:included|extra|not included)|\bHT\b|\bTTC\b|avant taxes|before tax/i,
  quote: /soumission|devis|estimation|sur demande|get a quote|free quote|request a quote|estimate/i,
  refund: /politique de (?:retour|remboursement|retours)|rembours|retours? et [ée]changes?|refund|returns? policy|returns? &|annulation|cancellation policy|^retours$/i,
  refundHref: /[/-](?:refunds?|returns?|retours?|remboursements?|annulation|cancellation)(?:[-_/.]|$)/i,
  terms: /conditions (?:g[ée]n[ée]rales|d['’]utilisation|de vente|de service)|modalit[ée]s|\bCG[VU]\b|terms (?:of (?:use|service|sale)|and conditions|& conditions)|^terms$/i,
  termsHref: /[/-](?:terms|conditions|cgv|cgu|modalites|legal)(?:[-_/.]|$)/i,
  contact: /contact|nous joindre|joindre|écrivez-nous|get in touch/i,
  about: /à propos|a propos|qui sommes|notre (?:équipe|histoire|entreprise)|about|our (?:team|story)/i,
  shipping: /livraison|exp[ée]dition|shipping|delivery/i,
  delay: /\b\d+\s*(?:(?:à|-|–|to)\s*\d+\s*)?(?:jours?|days?|semaines?|weeks?|heures?|hours?|h)\b/i,
  execution: /d[ée]lai|dans les \d|sous \d|within \d|en moins de|rendez-vous|appointment|r[ée]ponse (?:en|sous|dans|within)|reply within|turnaround/i,
  warranty: /garantie|warranty|satisfait ou rembours|satisfaction guaranteed|money[- ]back/i,
  reviews: /\bavis (?:de nos |des )?clients|t[ée]moignages?|ce que (?:nos|les) clients|reviews?\b|testimonials?|what (?:our )?clients say/i,
  // Lien vers des avis (pas un simple lien d'itinéraire Google Maps)
  reviewSource: /g\.page\/r\/|search\.google\.com\/local\/(?:writereview|reviews)|google\.[a-z.]+\/maps\/place\/[^"'\s]*\/reviews|trustpilot|facebook\.com\/[^"'\s]+\/reviews|yelp\.|houzz\.|pagesjaunes|yellowpages/i,
  expertise: /depuis\s+(?:19|20)\d{2}|since\s+(?:19|20)\d{2}|\d+\s+ans d['’]exp[ée]rience|\d+\+?\s+years? (?:of )?experience|certifi[ée]e?s?(?![a-z])|certified|certification (?:de|du|des|en|iso)|accr[ée]dit[ée]|licence (?:rbq|n[°o]|no\.?|#|num[ée]ro|d['’]entrepreneur|professionnelle)|licen[cs]ed|\bRBQ\b|membre (?:de|du|des)|member of|dipl[ôo]m[ée]|r[ée]alisations|portfolio|[ée]tudes? de cas|case stud|projets r[ée]alis[ée]s|award|ordre des/i,
  cta: /contact|joindre|soumission|devis|estimation|r[ée]serv|rendez-vous|acheter|commander|panier|magasiner|essai|inscri|appel|appelez|écrivez|d[ée]marrer|commencer|call|book|buy|shop|order|quote|get started|start|sign up|try|demo|d[ée]monstration|t[ée]l[ée]charger|download/i,
  urgency: /plus que \d+|il (?:ne )?reste (?:seulement |que )?\d+|derni[eè]res? (?:chance|places?|unit[ée]s?)|offre (?:se termine|prend fin|expire)|termine (?:ce soir|aujourd['’]hui|bient[ôo]t)|aujourd['’]hui seulement|seulement aujourd['’]hui|d[ée]p[êe]chez|faites vite|only \d+ left|last chance|ends (?:tonight|today|soon)|hurry|limited time|offre limit[ée]e|temps limit[ée]|\d+ personnes? (?:regardent|consultent)|\d+ people (?:are )?(?:viewing|looking)/gi,
  countdown: /(?:class|id)\s*=\s*["'][^"']*(?:countdown|count-down|compte-?a-?rebours|timer)[^"']*["']/i,
  promise: /garanti(?:e|s|es)?\s*(?:à\s*)?100\s*%|100\s*%\s*garanti|r[ée]sultats garantis|guaranteed results|premi[eè]re (?:page|position) (?:de|sur) google|1re page (?:de )?google|first page (?:of|on) google|#\s?1 (?:sur|on) google|\ble meilleur\b|\bla meilleure\b|\bles meilleur(?:e)?s\b|\bthe best\b|\bn[o°º]\s?1\b|\bnum[ée]ro un\b|number one|imbattable|unbeatable|\ble moins cher\b|cheapest|sans aucun risque|risk[- ]free|miracle|r[ée]volutionnaire|du jour au lendemain|overnight success/gi,
  pay: /stripe|paypal|shopify|squareup|square\.com|moneris|clover|helcim|woocommerce|apple ?pay|google ?pay|interac|global ?payments|bambora|authorize\.net|adyen/i,
  shop: /ajouter au panier|add to cart|\/cart\b|\/panier\b|checkout|passer (?:à la caisse|la commande)|"@type"\s*:\s*"Product"/i,
};

const STOP = new Set(
  "avec pour dans plus vous votre vos nous notre nos sans sur tout tous toute toutes cette ces mais elle elles ils leur leurs être avoir fait faire comme aussi très bien chez entre depuis this that with your from have will what when where which more most just only into over than then them they their there these those about would could should".split(" ")
);

const words = (s: string) =>
  (s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]{4,}/g) ?? []).filter((w) => !STOP.has(w));

const uniq = <T,>(a: T[]) => [...new Set(a)];
const cut = (s: string, n = 80) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Mots trouvés, sauf ceux précédés d'une négation (« aucune certification n'est requise »). */
export function negFree(text: string, re: RegExp): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 25), m.index ?? 0).toLowerCase();
    if (/\b(?:aucune?|pas de|sans|ni|no|not|without|non)\s+(?:\S+\s+)?$/.test(before)) continue;
    out.push(m[0].toLowerCase());
  }
  return uniq(out);
}

function around(text: string, re: RegExp, n = 70): string | null {
  const m = text.match(new RegExp(re.source, re.flags.replace("g", "")));
  if (!m || m.index === undefined) return null;
  return cut(text.slice(Math.max(0, m.index - 20), m.index + m[0].length + 30).trim(), n);
}

// ── Les 15 vérifications ────────────────────────────────────────────────────

const L = (fr: string, en: string): T2 => ({ fr, en });

export function trustFrom(input: TrustInput): TrustReport {
  const pages = input.pages.map((p) => ({ ...p, text: visibleText(p.html), links: anchors(p.html, p.url), ld: jsonLd(p.html) }));
  const home = pages[0] ?? { url: input.finalUrl, html: "", text: "", links: [] as Anchor[], ld: "" };
  const all = pages.map((p) => p.text).join(" \n ");
  const allLd = pages.map((p) => p.ld).join("\n");
  const allLinks = pages.flatMap((p) => p.links);
  const allHtml = pages.map((p) => p.html).join("\n");
  const linkMatch = (text: RegExp, href?: RegExp) => allLinks.find((a) => text.test(a.text) || (href ? href.test(a.href) : false));
  const isShop = RE.shop.test(allHtml);
  const checks: TrustCheck[] = [];
  const add = (code: string, weight: number, status: TrustStatus, label: T2, detail: T2, evidence: (string | null | undefined)[] = []) =>
    checks.push({ code, weight, status, label, detail, evidence: uniq(evidence.filter((e): e is string => !!e)).slice(0, 4) });

  // 1. Identité claire
  const legal = around(all, RE.legal);
  const orgLd = /"@type"\s*:\s*"(?:Organization|LocalBusiness|Corporation|[A-Za-z]+Business|ProfessionalService|Store)"/.test(allLd);
  const legalName = allLd.match(/"legalName"\s*:\s*"([^"]{2,80})"/)?.[1];
  const about = linkMatch(RE.about, /\/(?:about|a-propos|apropos|qui-sommes-nous|equipe|team)(?:[-_/.]|$)/i);
  const idSignals = [legal || legalName || orgLd ? 1 : 0, about ? 1 : 0].reduce((a, b) => a + b, 0);
  add(
    "identity",
    8,
    idSignals === 2 ? "ok" : idSignals === 1 ? "warn" : "fail",
    L("Identité claire de l'entreprise", "Clear business identity"),
    idSignals === 2
      ? L("Le nom de l'entreprise et une page « À propos » sont visibles.", "The business name and an About page are visible.")
      : L(
          "Montrez le nom légal de l'entreprise (ou son numéro d'entreprise) et une page « À propos » qui dit qui est derrière le site.",
          "Show the legal business name (or business number) and an About page that says who runs the site."
        ),
    [legalName && `legalName : ${legalName}`, legal, about && `${about.text || about.href}`]
  );

  // 2. Coordonnées et zone desservie
  const hasMail = RE.email.test(all) || /href\s*=\s*["']mailto:/i.test(allHtml);
  const hasTel = /href\s*=\s*["']tel:/i.test(allHtml) || RE.phone.test(all);
  const formsFound = pages.flatMap((p) => forms(p.html));
  const reach = hasMail || hasTel || formsFound.length > 0;
  const place = RE.postal.test(all) || RE.street.test(all) || RE.area.test(all) || /"areaServed"|"address"\s*:/.test(allLd);
  add(
    "contact",
    8,
    reach && place ? "ok" : reach || place ? "warn" : "fail",
    L("Coordonnées et zone desservie", "Contact details and service area"),
    reach && place
      ? L("Le visiteur peut vous joindre et sait où vous servez.", "Visitors can reach you and know where you serve.")
      : !reach
        ? L("Aucun courriel, téléphone ni formulaire trouvé : donnez au moins un moyen de vous joindre.", "No email, phone or form found: give at least one way to reach you.")
        : L("Dites où vous servez : adresse, ville ou zone desservie (aussi dans les données structurées).", "Say where you serve: address, city or service area (also in structured data)."),
    [hasMail ? "courriel" : null, hasTel ? "téléphone" : null, formsFound.length ? `${formsFound.length} formulaire(s)` : null, around(all, RE.area) ?? around(all, RE.postal)]
  );

  // 3. Prix, taxes et frais
  const priceEx = around(all, RE.price, 60);
  const taxEx = around(all, RE.tax, 60);
  const quoteEx = around(all, RE.quote, 60);
  add(
    "prices",
    7,
    priceEx ? (taxEx ? "ok" : "warn") : isShop ? "fail" : quoteEx ? "ok" : "warn",
    L("Prix, taxes et frais bien indiqués", "Prices, taxes and fees clearly shown"),
    priceEx
      ? taxEx
        ? L("Des prix sont affichés avec une mention des taxes.", "Prices are shown with a tax mention.")
        : L("Des prix sont affichés sans mention des taxes ni des frais : précisez « taxes en sus » ou « taxes incluses » et les frais de livraison.", "Prices are shown with no mention of taxes or fees: say whether taxes are included and give delivery fees.")
      : quoteEx
        ? L("Pas de prix affiché, mais le site explique qu'il fonctionne sur soumission.", "No price shown, but the site says it works on quotes.")
        : L("Aucun prix ni mention de soumission : donnez un prix de départ ou expliquez comment obtenir un prix.", "No price and no quote wording: give a starting price or explain how to get one."),
    [priceEx, taxEx, !priceEx ? quoteEx : null]
  );

  // 4. Politique de remboursement
  const refund = linkMatch(RE.refund, RE.refundHref);
  const refundTxt = !refund ? around(all, RE.refund) : null;
  add(
    "refund",
    6,
    refund || refundTxt ? "ok" : isShop ? "fail" : "warn",
    L("Politique de remboursement ou d'annulation", "Refund or cancellation policy"),
    refund || refundTxt
      ? L("Une politique de retour, de remboursement ou d'annulation est accessible.", "A return, refund or cancellation policy is available.")
      : isShop
        ? L("Boutique sans politique de retour trouvée : ajoutez-la et liez-la en bas de chaque page.", "Shop with no return policy found: add one and link it in every footer.")
        : L("Aucune politique d'annulation trouvée : dites ce qui arrive si le client annule.", "No cancellation policy found: say what happens if a client cancels."),
    [refund && (refund.text || refund.href), refundTxt]
  );

  // 5. Conditions générales
  const terms = linkMatch(RE.terms, RE.termsHref);
  add(
    "terms",
    6,
    terms ? "ok" : isShop ? "fail" : "warn",
    L("Conditions générales", "Terms and conditions"),
    terms ? L("Les conditions sont liées depuis le site.", "Terms are linked from the site.") : L("Aucun lien vers des conditions d'utilisation ou de vente trouvé.", "No link to terms of use or sale found."),
    [terms && (terms.text || terms.href)]
  );

  // 6. Délais de livraison ou d'exécution
  const shipEx = around(all, RE.shipping);
  const delayNearShip = (() => {
    const re = new RegExp(`(?:${RE.shipping.source})[^.]{0,80}?(?:${RE.delay.source})|(?:${RE.delay.source})[^.]{0,60}?(?:${RE.shipping.source})`, "i");
    return around(all, re, 90);
  })();
  const execEx = around(all, new RegExp(`(?:${RE.execution.source})`, "i"), 80);
  const delayOk = isShop ? !!delayNearShip : !!(delayNearShip || execEx);
  add(
    "delivery",
    5,
    delayOk ? "ok" : isShop && !shipEx ? "fail" : "warn",
    L("Délais de livraison ou d'exécution", "Delivery or turnaround times"),
    delayOk
      ? L("Le visiteur sait en combien de temps il sera livré ou servi.", "Visitors know how soon they will be delivered or served.")
      : isShop
        ? L("Donnez un délai de livraison chiffré (ex. « 3 à 5 jours ouvrables »).", "Give a delivery time in days (e.g. \"3 to 5 business days\").")
        : L("Dites en combien de temps vous répondez ou commencez (ex. « réponse en 24 h »).", "Say how soon you reply or start (e.g. \"reply within 24 h\")."),
    [delayNearShip ?? execEx]
  );

  // 7. Garanties
  const warrantyEx = around(all, RE.warranty);
  add(
    "warranty",
    4,
    warrantyEx ? "ok" : "warn",
    L("Garanties", "Warranties"),
    warrantyEx
      ? L("Une garantie est mentionnée. Vérifiez qu'elle dit sa durée et ce qu'elle couvre.", "A warranty is mentioned. Check that it states its length and what it covers.")
      : L("Aucune garantie trouvée : si vous en offrez une, écrivez sa durée et ce qu'elle couvre.", "No warranty found: if you offer one, state its length and what it covers."),
    [warrantyEx]
  );

  // 8. Avis et témoignages crédibles
  const reviewsEx = around(all, RE.reviews);
  const rating = /"@type"\s*:\s*"(?:AggregateRating|Review)"/.test(allLd);
  const source = allLinks.find((a) => RE.reviewSource.test(a.href));
  add(
    "reviews",
    7,
    reviewsEx || rating ? (source || rating ? "ok" : "warn") : "warn",
    L("Avis et témoignages crédibles", "Credible reviews and testimonials"),
    reviewsEx || rating
      ? source || rating
        ? L("Des avis sont présentés avec une source vérifiable.", "Reviews are shown with a verifiable source.")
        : L("Des témoignages sont affichés sans source : ajoutez le prénom, la ville, la date ou un lien vers les avis Google.", "Testimonials are shown with no source: add first name, city, date or a link to Google reviews.")
      : L("Aucun avis ni témoignage trouvé. N'en inventez pas : demandez-en à vos vrais clients.", "No reviews or testimonials found. Never invent them: ask real clients."),
    [reviewsEx, source && source.href.slice(0, 80), rating ? "AggregateRating" : null]
  );

  // 9. Preuves d'expertise
  const expertise = negFree(all, RE.expertise);
  add(
    "expertise",
    6,
    expertise.length ? "ok" : "warn",
    L("Preuves d'expertise", "Proof of expertise"),
    expertise.length
      ? L("Le site montre de l'expérience, des certifications ou des réalisations.", "The site shows experience, certifications or past work.")
      : L("Montrez vos années d'expérience, licences, certifications ou réalisations.", "Show your years of experience, licences, certifications or past work."),
    [expertise[0] ?? null]
  );

  // 10. Boutons d'action visibles
  const homeTop = home.text.slice(0, Math.max(600, Math.floor(home.text.length * 0.3)));
  const ctaTexts = uniq(
    [...home.links.map((a) => a.text), ...[...home.html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)].map((m) => decodeEntities(m[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim())]
      .filter((t) => t && t.length <= 40 && RE.cta.test(t))
  );
  const ctaTop = ctaTexts.find((t) => homeTop.includes(t));
  add(
    "cta",
    8,
    ctaTop ? "ok" : ctaTexts.length ? "warn" : "fail",
    L("Boutons d'action visibles", "Visible calls to action"),
    ctaTop
      ? L("Un bouton d'action se voit dès le haut de l'accueil.", "A call to action shows near the top of the home page.")
      : ctaTexts.length
        ? L("Les boutons d'action sont plus bas dans la page : placez-en un dans le haut de l'accueil.", "Calls to action are low on the page: put one near the top of the home page.")
        : L("Aucun bouton d'action clair trouvé sur l'accueil (contact, soumission, achat, réservation).", "No clear call to action found on the home page (contact, quote, buy, book)."),
    ctaTexts.slice(0, 3)
  );

  // 11. Absence de fausses urgences
  const urgency = uniq(all.match(RE.urgency) ?? []);
  const countdown = RE.countdown.test(allHtml);
  add(
    "urgency",
    7,
    urgency.length || countdown ? "warn" : "ok",
    L("Absence de fausses urgences", "No false urgency"),
    urgency.length || countdown
      ? L("Messages d'urgence trouvés : gardez-les seulement s'ils sont vrais, avec une vraie date de fin ou un vrai stock.", "Urgency messages found: keep them only if true, with a real end date or real stock.")
      : L("Aucun message d'urgence ni compte à rebours trouvé.", "No urgency message or countdown found."),
    [...urgency.slice(0, 3), countdown ? "compte à rebours" : null]
  );

  // 12. Absence de promesses exagérées
  const promises = uniq((all.match(RE.promise) ?? []).map((s) => s.toLowerCase()));
  add(
    "promises",
    7,
    promises.length >= 3 ? "fail" : promises.length ? "warn" : "ok",
    L("Absence de promesses exagérées", "No exaggerated promises"),
    promises.length
      ? L("Promesses absolues trouvées (meilleur, garanti à 100 %, n° 1…) : gardez seulement ce que vous pouvez prouver.", "Absolute claims found (best, 100% guaranteed, #1…): keep only what you can prove.")
      : L("Aucune promesse absolue trouvée.", "No absolute claim found."),
    promises.slice(0, 4)
  );

  // 13. Formulaire simple et transparent
  const worst = formsFound.reduce<{ status: TrustStatus; why: string[] }>(
    (acc, f) => {
      if (f.preChecked) return { status: "fail", why: [...acc.why, "case cochée d'avance"] };
      if (f.fields > 8 || !f.privacy) return { status: acc.status === "fail" ? "fail" : "warn", why: [...acc.why, f.fields > 8 ? `${f.fields} champs` : "sans mention de confidentialité"] };
      return acc;
    },
    { status: "ok", why: [] }
  );
  add(
    "form",
    6,
    formsFound.length ? worst.status : hasMail || hasTel ? "na" : "warn",
    L("Formulaire simple et transparent", "Simple, transparent form"),
    !formsFound.length
      ? hasMail || hasTel
        ? L("Aucun formulaire : le visiteur vous joint par courriel ou téléphone.", "No form: visitors reach you by email or phone.")
        : L("Aucun formulaire ni courriel trouvé.", "No form or email found.")
      : worst.status === "ok"
        ? L("Formulaire court, avec une mention de confidentialité.", "Short form, with a privacy notice.")
        : worst.status === "fail"
          ? L("Une case (infolettre ou consentement) est cochée d'avance : le visiteur doit la cocher lui-même.", "A box (newsletter or consent) is ticked in advance: visitors must tick it themselves.")
          : L("Gardez 8 champs au plus et dites près du bouton à quoi servent les renseignements.", "Keep 8 fields at most and say near the button what the information is used for."),
    uniq(worst.why)
  );

  // 14. Sécurité du paiement
  const https = /^https:/i.test(input.finalUrl);
  const hsts = !!input.headers["strict-transport-security"];
  const mixed = https && /<(?:script|img|iframe|link)\b[^>]*\s(?:src|href)\s*=\s*["']http:\/\//i.test(home.html);
  const payEx = allHtml.match(RE.pay)?.[0];
  add(
    "security",
    9,
    !https ? "fail" : mixed || (isShop && !payEx) ? "warn" : "ok",
    L("Sécurité du site et du paiement", "Site and payment security"),
    !https
      ? L("Le site n'est pas en HTTPS : le navigateur l'affiche comme non sécurisé.", "The site is not on HTTPS: browsers show it as not secure.")
      : mixed
        ? L("Des fichiers sont chargés en HTTP sur une page HTTPS : passez-les en HTTPS.", "Files load over HTTP on an HTTPS page: switch them to HTTPS.")
        : isShop && !payEx
          ? L("Boutique en HTTPS, mais aucun service de paiement connu repéré : nommez votre mode de paiement sécurisé.", "Shop on HTTPS, but no known payment service spotted: name your secure payment method.")
          : L("Site en HTTPS" + (payEx ? `, paiement par ${payEx}` : "") + ".", "Site on HTTPS" + (payEx ? `, payment by ${payEx}` : "") + "."),
    [https ? "HTTPS" : "HTTP", hsts ? "HSTS" : null, payEx ?? null]
  );

  // 15. Cohérence entre publicité et page d'arrivée
  const ad = (input.adText ?? "").trim().slice(0, MAX_AD_TEXT);
  if (!ad) {
    add(
      "ad_match",
      6,
      "na",
      L("Cohérence entre publicité et page d'arrivée", "Ad and landing page match"),
      L("Collez le texte de votre publicité pour comparer avec la page d'arrivée.", "Paste your ad text to compare it with the landing page."),
      []
    );
  } else {
    const adWords = uniq(words(ad));
    const pageWords = new Set(words(home.text));
    const found = adWords.filter((w) => pageWords.has(w));
    const share = adWords.length ? found.length / adWords.length : 1;
    const adPrices = uniq((ad.match(new RegExp(RE.price.source, "g")) ?? []).map((p) => p.replace(/\s/g, "")));
    const homeFlat = home.text.replace(/\s/g, "");
    const missingPrices = adPrices.filter((p) => !homeFlat.includes(p));
    const missing = adWords.filter((w) => !pageWords.has(w)).slice(0, 4);
    add(
      "ad_match",
      6,
      missingPrices.length || share < 0.25 ? "fail" : share < 0.5 ? "warn" : "ok",
      L("Cohérence entre publicité et page d'arrivée", "Ad and landing page match"),
      missingPrices.length
        ? L("Un prix de la publicité n'apparaît pas sur la page d'arrivée.", "A price in the ad does not appear on the landing page.")
        : share < 0.5
          ? L("La page d'arrivée reprend peu les mots de la publicité : le visiteur risque de croire qu'il est au mauvais endroit.", "The landing page repeats few of the ad's words: visitors may think they are in the wrong place.")
          : L("La page d'arrivée reprend l'offre de la publicité.", "The landing page matches the ad's offer."),
      [`${Math.round(share * 100)} %`, ...missingPrices.map((p) => `prix absent : ${p}`), ...(share < 0.5 ? missing.map((w) => `absent : ${w}`) : [])]
    );
  }

  // Éléments repérés (radar, secteur, preuves) et pages utiles (dossier de confiance)
  const elements = Object.fromEntries(ELEMENT_CODES.map((c) => [c, EL[c] ? negFree(all, EL[c]!).length > 0 : false])) as Record<ElementCode, boolean>;
  elements.indicative_price = !!priceEx || /[àa] partir de\s*\d|starting at\s*\$?\d|d[èe]s\s*\d+\s*\$/i.test(all);
  elements.guarantee = !!warrantyEx;
  elements.testimonials = elements.testimonials || !!reviewsEx || rating;
  elements.contact_form = formsFound.length > 0;
  elements.delivery_time = delayOk;
  elements.returns = elements.returns || !!refund || !!refundTxt;
  // Bouton d'action après les avantages : un bouton d'action dans la seconde moitié de l'accueil
  const homeBottom = home.text.slice(Math.floor(home.text.length * 0.5));
  elements.cta_after_benefits = ctaTexts.some((t) => homeBottom.includes(t));
  const privacy = linkMatch(/confidentialit|privacy|vie priv[ée]e|données personnelles/i, /[/-](?:privacy|confidentialite|politique-de-confidentialite|vie-privee)(?:[-_/.]|$)/i);
  const contactLink = linkMatch(RE.contact, /\/(?:contact|nous-joindre|joindre)/i);
  const found: TrustReport["found"] = {};
  if (privacy) found.privacy = privacy.href;
  if (terms) found.terms = terms.href;
  if (refund) found.refund = refund.href;
  if (contactLink) found.contact = contactLink.href;
  if (about) found.about = about.href;
  if (source) found.reviews = source.href;

  const scored = checks.filter((c) => c.status !== "na");
  const total = scored.reduce((s, c) => s + c.weight, 0);
  const got = scored.reduce((s, c) => s + (c.status === "ok" ? c.weight : c.status === "warn" ? c.weight / 2 : 0), 0);
  return {
    site: input.site,
    elements,
    found,
    score: total ? Math.round((got / total) * 100) : 0,
    isShop,
    checks,
    pagesRead: pages.map((p) => p.url),
    disclaimer: TRUST_DISCLAIMER,
    ...(input.adRegions?.length ? { adFindings: checkAd(home.text.slice(0, 4000), input.adRegions) } : {}),
  };
}

// ── Lecture du site (réseau) ────────────────────────────────────────────────

/** Pages utiles à lire après l'accueil, sur le même site, dans l'ordre de priorité. */
export function pickPages(home: string, links: Anchor[]): string[] {
  const origin = new URL(home).origin;
  const same = links.filter((a) => {
    try {
      const u = new URL(a.href);
      return u.origin === origin && u.pathname !== new URL(home).pathname && !/\.(pdf|jpe?g|png|gif|zip|docx?)$/i.test(u.pathname);
    } catch {
      return false;
    }
  });
  const pick: string[] = [];
  const tries: [RegExp, RegExp][] = [
    [RE.contact, /\/(?:contact|nous-joindre|joindre)/i],
    [RE.about, /\/(?:about|a-propos|apropos|qui-sommes-nous|equipe|team)/i],
    [RE.refund, RE.refundHref],
    [RE.terms, RE.termsHref],
    [RE.shipping, /\/(?:livraison|expedition|shipping|delivery)/i],
  ];
  for (const [text, href] of tries) {
    const a = same.find((x) => (text.test(x.text) || href.test(x.href)) && !pick.includes(x.href.split("#")[0]));
    if (a) pick.push(a.href.split("#")[0]);
    if (pick.length >= MAX_EXTRA_PAGES) break;
  }
  return pick;
}

/** Régions publicitaires valides seulement, 6 au plus. */
export function cleanAdRegions(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [];
  return [...new Set(list.map((r) => String(r).trim()).filter((r) => !!adRegion(r)))].slice(0, 6);
}

export async function runTrustCheck(url: string, adText?: string, adRegions: string[] = []): Promise<TrustReport> {
  const first = await safeFetch(url);
  if (first.status >= 400 || !/html/i.test(first.contentType)) throw new FetchRefused("The page could not be read");
  const homeUrl = first.url;
  const extra = pickPages(homeUrl, anchors(first.body, homeUrl));
  const more = await Promise.all(
    extra.map(async (u) => {
      try {
        const p = await safeFetch(u);
        return p.status < 400 && /html/i.test(p.contentType) ? { url: p.url, html: p.body } : null;
      } catch {
        return null;
      }
    })
  );
  return trustFrom({
    site: url,
    finalUrl: homeUrl,
    headers: first.headers,
    pages: [{ url: homeUrl, html: first.body }, ...more.filter((p): p is TrustPage => !!p)],
    adText,
    adRegions,
  });
}
