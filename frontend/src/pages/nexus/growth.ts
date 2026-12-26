/**
 * NOXEL NEXUS — préparation à la croissance (v3) : radar des éléments manquants,
 * comparateur de maturité par secteur, planificateur de preuves et dossier de confiance.
 * Module pur : il lit les éléments repérés par le vérificateur de confiance (trust-check,
 * champ `elements`) et ne juge jamais si ce qui est écrit est vrai. Aucun concurrent n'est
 * nommé : le comparateur part des attentes normales d'un secteur.
 */
export type T2 = { fr: string; en: string };
export type Lang = "fr" | "en";
export type Elements = Record<string, boolean>;

const L = (fr: string, en: string): T2 => ({ fr, en });

/** Éléments qui aident un visiteur à comprendre, croire et agir. */
export const ELEMENTS: Record<string, { label: T2; why: T2 }> = {
  for_who: { label: L("Section « Pour qui »", "\"Who it's for\" section"), why: L("Le visiteur doit se reconnaître en quelques secondes.", "Visitors need to recognise themselves in seconds.") },
  proof: { label: L("Preuve concrète (résultats, études de cas, chiffres)", "Concrete proof (results, case studies, figures)"), why: L("Une promesse sans preuve convainc peu.", "A promise without proof convinces few.") },
  indicative_price: { label: L("Prix indicatif ou « à partir de »", "Indicative or starting price"), why: L("Sans repère de prix, beaucoup partent comparer ailleurs.", "With no price hint, many leave to compare elsewhere.") },
  cta_after_benefits: { label: L("Bouton d'action après les avantages", "Call to action after the benefits"), why: L("Le visiteur convaincu doit pouvoir agir sans remonter la page.", "A convinced visitor should act without scrolling back up.") },
  faq: { label: L("Questions fréquentes", "Frequently asked questions"), why: L("Elles lèvent les dernières hésitations, et les IA les citent.", "They remove last doubts, and AI tools quote them.") },
  process: { label: L("Explication du processus (étapes)", "How it works (steps)"), why: L("Savoir ce qui arrive après le premier contact rassure.", "Knowing what happens after first contact reassures.") },
  guarantee: { label: L("Garantie", "Guarantee"), why: L("Elle réduit le risque perçu.", "It lowers the perceived risk.") },
  testimonials: { label: L("Avis ou témoignages", "Reviews or testimonials"), why: L("D'autres clients rassurent plus que l'entreprise elle-même.", "Other clients reassure more than the business itself.") },
  certification: { label: L("Licence, certification ou association", "Licence, certification or membership"), why: L("Une preuve externe de sérieux.", "External proof of seriousness.") },
  experience: { label: L("Années d'expérience", "Years of experience"), why: L("La durée montre la stabilité.", "Longevity shows stability.") },
  portfolio: { label: L("Réalisations ou portfolio", "Past work or portfolio"), why: L("Montrer vaut mieux que dire.", "Showing beats telling.") },
  demo: { label: L("Démonstration ou essai", "Demo or trial"), why: L("Essayer enlève le doute.", "Trying removes doubt.") },
  hours: { label: L("Heures d'ouverture", "Opening hours"), why: L("Le client doit savoir quand venir ou appeler.", "Customers need to know when to come or call.") },
  menu: { label: L("Menu en ligne", "Online menu"), why: L("C'est la première chose cherchée pour un restaurant.", "It's the first thing people look for at a restaurant.") },
  team: { label: L("Équipe ou « À propos »", "Team or About"), why: L("Des visages et une histoire rendent l'entreprise réelle.", "Faces and a story make the business real.") },
  contact_form: { label: L("Formulaire de contact ou de soumission", "Contact or quote form"), why: L("Agir doit être simple.", "Taking action must be easy.") },
  returns: { label: L("Politique de retour", "Return policy"), why: L("Indispensable pour acheter en ligne en confiance.", "Essential to buy online with confidence.") },
  delivery_time: { label: L("Délais annoncés", "Stated lead times"), why: L("Le client veut savoir quand il sera servi.", "Customers want to know when they'll be served.") },
};

/** Ce que le radar regarde toujours, dans l'ordre d'effet probable sur la conversion. */
export const RADAR_CORE = ["for_who", "proof", "indicative_price", "cta_after_benefits", "testimonials", "process", "faq", "guarantee"];

export type Radar = { missing: string[]; message: T2 };

/** Radar des éléments manquants : ce qui empêche probablement la conversion. */
export function radarFrom(elements: Elements, trustScore: number | null, isShop = false): Radar {
  const core = isShop ? [...RADAR_CORE, "returns", "delivery_time"] : RADAR_CORE;
  const missing = core.filter((c) => !elements[c]);
  const n = missing.length;
  const pro = (trustScore ?? 0) >= 70;
  const message =
    n === 0
      ? L("Aucun élément clé ne manque parmi ceux que NEXUS repère.", "No key element is missing among those NEXUS spots.")
      : pro
        ? L(`Votre site semble professionnel, mais il manque ${n} élément${n > 1 ? "s" : ""} qui freine${n > 1 ? "nt" : ""} probablement la conversion.`, `Your site looks professional, but ${n} element${n > 1 ? "s" : ""} probably hold${n > 1 ? "" : "s"} back conversion.`)
        : L(`Il manque ${n} élément${n > 1 ? "s" : ""} qui aide${n > 1 ? "nt" : ""} le visiteur à passer à l'action.`, `${n} element${n > 1 ? "s" : ""} that help visitors take action ${n > 1 ? "are" : "is"} missing.`);
  return { missing, message };
}

/** Attentes normales par secteur (sans concurrents) : éléments attendus, les plus importants d'abord. */
export const SECTORS: { code: string; label: T2; expected: string[] }[] = [
  { code: "restaurant", label: L("Restaurant", "Restaurant"), expected: ["menu", "hours", "contact_form", "testimonials", "indicative_price", "team"] },
  { code: "contractor", label: L("Entrepreneur ou couvreur", "Contractor or roofer"), expected: ["certification", "portfolio", "testimonials", "guarantee", "process", "experience", "contact_form", "for_who"] },
  { code: "web_agency", label: L("Agence Web", "Web agency"), expected: ["portfolio", "proof", "process", "indicative_price", "testimonials", "team", "faq", "for_who"] },
  { code: "clinic", label: L("Clinique", "Clinic"), expected: ["certification", "team", "hours", "process", "faq", "contact_form", "testimonials"] },
  { code: "photographer", label: L("Photographe", "Photographer"), expected: ["portfolio", "indicative_price", "testimonials", "process", "for_who", "contact_form"] },
  { code: "shop", label: L("Boutique en ligne", "Online shop"), expected: ["returns", "delivery_time", "indicative_price", "testimonials", "guarantee", "faq", "contact_form"] },
  { code: "saas", label: L("Logiciel (SaaS)", "Software (SaaS)"), expected: ["indicative_price", "demo", "for_who", "proof", "faq", "testimonials", "process"] },
  { code: "professional", label: L("Cabinet professionnel", "Professional firm"), expected: ["certification", "team", "experience", "process", "for_who", "faq", "contact_form"] },
];

export type SectorResult = { sector: string; maturity: number; matched: string[]; missing: string[]; message: T2 };

/** Comparateur de maturité : part des attentes du secteur présentes (les 3 premières comptent double). */
export function sectorFrom(elements: Elements, sectorCode: string, complianceOk = true): SectorResult | null {
  const s = SECTORS.find((x) => x.code === sectorCode);
  if (!s) return null;
  const weight = (i: number) => (i < 3 ? 2 : 1);
  const total = s.expected.reduce((a, _, i) => a + weight(i), 0);
  const got = s.expected.reduce((a, c, i) => a + (elements[c] ? weight(i) : 0), 0);
  const maturity = Math.round((got / total) * 100);
  const missing = s.expected.filter((c) => !elements[c]);
  const message =
    maturity >= 80
      ? L(`Votre site répond aux attentes normales du secteur ${s.label.fr.toLowerCase()}.`, `Your site meets the usual expectations for ${s.label.en.toLowerCase()}.`)
      : complianceOk
        ? L(`Votre site est conforme sur les points vérifiés, mais son niveau de confiance est inférieur à celui attendu dans votre secteur (${s.label.fr.toLowerCase()}).`, `Your site passes the checks run, but its trust level is below what is expected in your sector (${s.label.en.toLowerCase()}).`)
        : L(`Votre site est en dessous des attentes du secteur (${s.label.fr.toLowerCase()}).`, `Your site is below the expectations of the sector (${s.label.en.toLowerCase()}).`);
  return { sector: s.code, maturity, matched: s.expected.filter((c) => elements[c]), missing, message };
}

/** Preuves possibles : ce qu'elles montrent et comment les obtenir. */
export const PROOFS: { code: string; covers: string[]; label: T2; how: T2 }[] = [
  { code: "case_study", covers: ["proof"], label: L("Une étude de cas", "A case study"), how: L("Un client, son problème, ce que vous avez fait, le résultat chiffré, avec sa permission.", "One client, their problem, what you did, the measured result, with their permission.") },
  { code: "real_photo", covers: ["team", "portfolio"], label: L("Une vraie photo", "A real photo"), how: L("Vous, votre équipe ou un chantier réel ; pas une photo de banque d'images.", "You, your team or a real job; not a stock photo.") },
  { code: "guarantee", covers: ["guarantee"], label: L("Une garantie claire", "A clear guarantee"), how: L("Durée, ce qui est couvert et comment la demander.", "Length, what is covered and how to claim it.") },
  { code: "review", covers: ["testimonials"], label: L("Un avis client vérifiable", "A verifiable client review"), how: L("Prénom, ville et date, ou un lien vers vos avis Google ; jamais inventé.", "First name, city and date, or a link to your Google reviews; never invented.") },
  { code: "demo", covers: ["demo"], label: L("Une démonstration", "A demonstration"), how: L("Une courte vidéo, un essai gratuit ou un exemple à manipuler.", "A short video, a free trial or a hands-on example.") },
  { code: "certification", covers: ["certification", "experience"], label: L("Une certification ou une licence", "A certification or licence"), how: L("Son numéro et un lien vers l'organisme qui la délivre.", "Its number and a link to the issuing body.") },
  { code: "process", covers: ["process", "delivery_time"], label: L("L'explication de votre processus", "Your process explained"), how: L("3 à 5 étapes, avec les délais de chacune.", "3 to 5 steps, with the timing of each.") },
  { code: "result", covers: ["proof", "portfolio"], label: L("Une preuve de résultat", "A proof of result"), how: L("Avant/après, chiffres réels ou capture d'un résultat obtenu.", "Before/after, real figures or a screenshot of a result achieved.") },
];

export type ProofStep = { code: string; label: T2; how: T2; because: string[] };

/** Planificateur de preuves : « Qu'est-ce qui prouve que cette entreprise mérite la confiance ? » */
export function proofPlan(elements: Elements, sectorCode?: string, max = 4): ProofStep[] {
  const sector = SECTORS.find((s) => s.code === sectorCode);
  const rank = (codes: string[]) => {
    if (!sector) return 0;
    const idx = codes.map((c) => sector.expected.indexOf(c)).filter((i) => i >= 0);
    return idx.length ? Math.min(...idx) : 99;
  };
  return PROOFS.filter((p) => p.covers.some((c) => !elements[c]))
    .map((p) => ({ ...p, because: p.covers.filter((c) => !elements[c]) }))
    .sort((a, b) => rank(a.covers) - rank(b.covers))
    .slice(0, max)
    .map(({ code, label, how, because }) => ({ code, label, how, because }));
}

// ── Dossier de confiance ────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeHref = (u: string) => (/^https?:\/\//i.test(u) ? esc(u) : "#");

export type DossierInput = {
  site: string;
  date: string;
  lang: Lang;
  score: number | null;
  dimensions: { label: string; score: number | null }[];
  found: Partial<Record<string, string>>;
  elements: Elements;
  actions: string[];
};

/** Dossier de confiance : page HTML autonome, imprimable en PDF, à montrer à un client ou un partenaire. */
export function dossierHtml(d: DossierInput): string {
  const t = (fr: string, en: string) => (d.lang === "fr" ? fr : en);
  const FOUND: [string, T2][] = [
    ["privacy", L("Politique de confidentialité", "Privacy policy")],
    ["terms", L("Conditions", "Terms")],
    ["refund", L("Retours ou annulation", "Returns or cancellation")],
    ["contact", L("Contact", "Contact")],
    ["about", L("À propos", "About")],
    ["reviews", L("Avis clients", "Client reviews")],
  ];
  const present = Object.keys(ELEMENTS).filter((c) => d.elements[c]);
  const absent = Object.keys(ELEMENTS).filter((c) => !d.elements[c]);
  const li = (items: string[]) => (items.length ? `<ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul>` : `<p class="muted">${t("Rien de repéré.", "Nothing spotted.")}</p>`);
  return `<!doctype html><html lang="${d.lang}"><head><meta charset="utf-8"><title>${esc(t("Dossier de confiance", "Trust file"))} · ${esc(d.site)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:780px;margin:32px auto;padding:0 20px;color:#111}h1{font-size:24px;margin:0}h2{font-size:17px;margin:26px 0 8px;border-bottom:2px solid #3ddc84;padding-bottom:4px}.muted{color:#666}.score{font-size:40px;font-weight:800}table{border-collapse:collapse;width:100%}td{padding:4px 8px;border-bottom:1px solid #eee}a{color:#1a7f4b}@media print{a{color:#111}}</style></head><body>
<h1>${esc(t("Dossier de confiance", "Trust file"))}</h1>
<p class="muted">${esc(d.site)} · ${esc(d.date)} · NOXEL NEXUS</p>
<h2>NEXUS Readiness Score</h2>
<p><span class="score">${d.score ?? "–"}</span> / 100</p>
<table>${d.dimensions.map((x) => `<tr><td>${esc(x.label)}</td><td style="text-align:right"><b>${x.score ?? "–"}</b></td></tr>`).join("")}</table>
<h2>${esc(t("Politiques et pages publiées", "Published policies and pages"))}</h2>
${li(FOUND.filter(([k]) => d.found[k]).map(([k, label]) => `<a href="${safeHref(d.found[k]!)}">${esc(label[d.lang])}</a>`))}
<h2>${esc(t("Preuves et éléments de confiance présents", "Trust elements present"))}</h2>
${li(present.map((c) => esc(ELEMENTS[c].label[d.lang])))}
<h2>${esc(t("Éléments à ajouter", "Elements to add"))}</h2>
${li(absent.map((c) => `${esc(ELEMENTS[c].label[d.lang])} <span class="muted">: ${esc(ELEMENTS[c].why[d.lang])}</span>`))}
<h2>${esc(t("Recommandations prioritaires", "Priority recommendations"))}</h2>
${d.actions.length ? `<ol>${d.actions.map((a) => `<li>${esc(a)}</li>`).join("")}</ol>` : `<p class="muted">${t("Aucune.", "None.")}</p>`}
<p class="muted" style="margin-top:28px;font-size:12px">${esc(t("Vérification technique automatisée de ce qui est publié sur le site, pas un avis juridique ni une attestation. NEXUS repère ce qui est écrit ; il ne vérifie pas si c'est vrai.", "Automated technical check of what the site publishes, not legal advice or a certification. NEXUS spots what is written; it does not check whether it is true."))}</p>
</body></html>`;
}
