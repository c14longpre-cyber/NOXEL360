/**
 * NOXEL NEXUS — catalogue des problèmes du diagnostic international.
 * Chaque problème : niveau, problème → pourquoi c'est important →
 * correction recommandée → exemple de code (idée 3 de la v2).
 */

export type Level = "critical" | "important" | "improvement" | "info";
export type T2 = { fr: string; en: string };

export type Issue = {
  level: Level;
  code: string;
  page?: string;
  problem: T2;
  why: T2;
  fix: T2;
  /** Exemple de code à copier (facultatif). */
  example?: string;
  /** Textes trouvés (ex. texte anglais sur une page française). */
  examples?: { kind: string; text: string }[];
};

export const LEVEL_WEIGHT: Record<Level, number> = { critical: 15, important: 6, improvement: 2, info: 0 };
export const LEVEL_ORDER: Record<Level, number> = { critical: 0, important: 1, improvement: 2, info: 3 };

type Ctx = Record<string, string | number | T2 | undefined>;

const fill = (t: string, c: Ctx, lang: "fr" | "en") =>
  t.replace(/\{(\w+)\}/g, (_m, k) => {
    const v = c[k];
    if (v === undefined) return "";
    return typeof v === "object" ? v[lang] : String(v);
  });
const T = (fr: string, en: string) => ({ fr, en });

type Def = { level: Level; problem: T2; why: T2; fix: T2; example?: string };

const DEFS: Record<string, Def> = {
  page_error: {
    level: "important",
    problem: T("La page répond avec le code {status}.", "The page answers with status {status}."),
    why: T("Une page en erreur ne s'affiche pas aux visiteurs et sort des résultats de recherche.", "An error page is not shown to visitors and drops out of search results."),
    fix: T("Rétablir la page, ou corriger les liens et hreflang qui y mènent.", "Restore the page, or fix the links and hreflang pointing to it."),
  },
  hreflang_target_error: {
    level: "critical",
    problem: T("Le hreflang « {lang} » mène à une page en erreur ({status}).", 'The "{lang}" hreflang leads to an error page ({status}).'),
    why: T("Google ignore tout le groupe de versions quand une des adresses est en erreur.", "Google ignores the whole set of versions when one address is broken."),
    fix: T("Faire pointer ce hreflang vers la page qui existe vraiment.", "Point this hreflang to the page that actually exists."),
    example: '<link rel="alternate" hreflang="{lang}" href="https://exemple.ca/{lang}/" />',
  },
  redirect_loop: {
    level: "critical",
    problem: T("Boucle de redirections : la page ne s'ouvre jamais.", "Redirect loop: the page never opens."),
    why: T("Les visiteurs et Google tournent en rond et abandonnent.", "Visitors and Google go round in circles and give up."),
    fix: T("Revoir les règles de redirection pour que chaque adresse mène à une page finale.", "Review the redirect rules so each address ends on a final page."),
  },
  redirect_chain: {
    level: "improvement",
    problem: T("{hops} redirections avant d'arriver à la page.", "{hops} redirects before reaching the page."),
    why: T("Chaque redirection ralentit la page et dilue la valeur des liens.", "Each redirect slows the page and dilutes link value."),
    fix: T("Rediriger directement vers l'adresse finale en une seule étape.", "Redirect straight to the final address in one step."),
  },
  hreflang_to_redirect: {
    level: "important",
    problem: T("Le hreflang « {lang} » pointe vers une adresse qui redirige ({target}).", 'The "{lang}" hreflang points to an address that redirects ({target}).'),
    why: T("Les hreflang doivent viser l'adresse finale ; sinon Google peut ignorer la version.", "hreflang must target the final address; otherwise Google may ignore that version."),
    fix: T("Mettre dans le hreflang l'adresse finale, après redirection.", "Put the final address, after redirects, in the hreflang."),
  },
  missing_html_lang: {
    level: "critical",
    problem: T("La balise <html> n'indique pas la langue.", "The <html> tag does not declare a language."),
    why: T("Les lecteurs d'écran, la traduction automatique et les moteurs devinent mal la langue.", "Screen readers, automatic translation and search engines guess the language poorly."),
    fix: T("Ajouter l'attribut lang sur la balise <html>.", "Add the lang attribute to the <html> tag."),
    example: '<html lang="{suggest}">',
  },
  wrong_html_lang: {
    level: "important",
    problem: T("La page est déclarée en « {declared} », mais son texte est surtout en {detected}.", 'The page declares "{declared}", but its text is mostly {detected}.'),
    why: T("Les lecteurs d'écran lisent avec le mauvais accent et Google peut mal classer la page.", "Screen readers use the wrong voice and Google may misclassify the page."),
    fix: T("Mettre la bonne langue sur la balise <html> de cette page.", "Set the right language on this page's <html> tag."),
    example: '<html lang="{suggest}">',
  },
  noindex_in_set: {
    level: "important",
    problem: T("La page est en noindex ({source}) mais fait partie d'un groupe hreflang.", "The page is noindex ({source}) but belongs to an hreflang set."),
    why: T("Une version noindex n'apparaît pas dans Google : ses visiteurs tombent sur la mauvaise langue.", "A noindex version never shows in Google: its visitors land on the wrong language."),
    fix: T("Retirer noindex de cette version, ou la retirer des hreflang.", "Remove noindex from this version, or remove it from the hreflang tags."),
    example: '<meta name="robots" content="index, follow" />',
  },
  robots_blocked: {
    level: "important",
    problem: T("robots.txt empêche Google de lire cette page.", "robots.txt stops Google from reading this page."),
    why: T("Google ne voit pas ses balises hreflang ni son contenu.", "Google cannot see its hreflang tags or its content."),
    fix: T("Autoriser ce chemin dans robots.txt.", "Allow this path in robots.txt."),
    example: "User-agent: *\nAllow: {path}",
  },
  canonical_other_language: {
    level: "critical",
    problem: T("La canonique pointe vers la version « {lang} » ({target}).", 'The canonical points to the "{lang}" version ({target}).'),
    why: T("Google garde seulement la page canonique : cette version linguistique disparaît des résultats.", "Google keeps only the canonical page: this language version disappears from results."),
    fix: T("Chaque version linguistique doit être sa propre canonique.", "Each language version must be its own canonical."),
    example: '<link rel="canonical" href="{self}" />',
  },
  canonical_elsewhere: {
    level: "important",
    problem: T("La canonique pointe vers une autre page ({target}) alors que la page a des hreflang.", "The canonical points to another page ({target}) while the page has hreflang tags."),
    why: T("Canonique et hreflang se contredisent ; Google peut ignorer les hreflang.", "Canonical and hreflang contradict each other; Google may ignore the hreflang."),
    fix: T("Mettre la canonique sur la page elle-même.", "Point the canonical to the page itself."),
    example: '<link rel="canonical" href="{self}" />',
  },
  invalid_hreflang_code: {
    level: "important",
    problem: T("Code hreflang invalide : « {lang} ».", 'Invalid hreflang code: "{lang}".'),
    why: T("Google ignore un code de langue ou de région qui n'existe pas.", "Google ignores a language or region code that does not exist."),
    fix: T("Utiliser un code valide{suggestion}.", "Use a valid code{suggestion}."),
    example: '<link rel="alternate" hreflang="fr-CA" href="https://exemple.ca/fr/" />',
  },
  no_french_page: {
    level: "critical",
    problem: T("Aucune page en français trouvée parmi les pages lues.", "No French page found among the pages read."),
    why: T("Au Québec, la Charte demande que le français soit au moins aussi présent que les autres langues.", "In Quebec, the Charter requires French to be at least as present as other languages."),
    fix: T("Publier une version française des pages principales : accueil, services, contact, conditions, confidentialité.", "Publish a French version of the main pages: home, services, contact, terms, privacy."),
  },
  no_hreflang: {
    level: "critical",
    problem: T("Le site a des pages en français et en anglais, mais aucune balise hreflang ne les relie.", "The site has French and English pages, but no hreflang tag links them."),
    why: T("Sans hreflang, Google peut montrer la page anglaise à un francophone, et l'inverse.", "Without hreflang, Google may show the English page to a French speaker, and vice versa."),
    fix: T("Dans le <head> de chaque version, lister toutes les versions, y compris elle-même, plus x-default.", "In each version's <head>, list every version, itself included, plus x-default."),
    example:
      '<link rel="alternate" hreflang="fr-CA" href="https://exemple.ca/fr/" />\n<link rel="alternate" hreflang="en-CA" href="https://exemple.ca/en/" />\n<link rel="alternate" hreflang="x-default" href="https://exemple.ca/fr/" />',
  },
  hreflang_missing_self: {
    level: "important",
    problem: T("Les balises hreflang ne listent pas la page elle-même.", "The hreflang tags do not list the page itself."),
    why: T("Google demande que chaque version se liste elle-même dans le groupe.", "Google requires each version to list itself in the set."),
    fix: T("Ajouter un hreflang qui pointe vers cette page.", "Add an hreflang pointing to this page."),
    example: '<link rel="alternate" hreflang="{lang}" href="{self}" />',
  },
  hreflang_not_reciprocal: {
    level: "important",
    problem: T("La version « {lang} » ({target}) ne renvoie pas vers cette page.", 'The "{lang}" version ({target}) does not link back to this page.'),
    why: T("Google ignore un lien hreflang qui n'a pas de retour.", "Google ignores an hreflang link that has no return link."),
    fix: T("Mettre les mêmes balises hreflang sur toutes les versions.", "Put the same hreflang tags on every version."),
    example: '<link rel="alternate" hreflang="{selfLang}" href="{self}" />',
  },
  hreflang_wrong_language: {
    level: "important",
    problem: T("Le hreflang « {lang} » mène à une page surtout en {detected}.", 'The "{lang}" hreflang leads to a page mostly in {detected}.'),
    why: T("Le visiteur arrive sur une page dans une langue qu'il n'a pas choisie.", "The visitor lands on a page in a language they did not choose."),
    fix: T("Faire pointer chaque hreflang vers la page dans la bonne langue.", "Point each hreflang to the page in the right language."),
  },
  missing_x_default: {
    level: "improvement",
    problem: T("Pas de hreflang « x-default ».", 'No "x-default" hreflang.'),
    why: T("x-default dit à Google quelle page montrer quand la langue du visiteur n'est pas offerte.", "x-default tells Google which page to show when the visitor's language is not offered."),
    fix: T("Ajouter x-default vers la page d'accueil ou de choix de langue.", "Add x-default pointing to the home or language-choice page."),
    example: '<link rel="alternate" hreflang="x-default" href="https://exemple.ca/" />',
  },
  english_on_french_page: {
    level: "important",
    problem: T("{count} texte(s) en anglais sur cette page en français{detail}.", "{count} English text(s) on this French page{detail}."),
    why: T("Le visiteur francophone bute sur l'anglais, surtout dans les boutons et formulaires ; au Québec, le français doit être au moins aussi présent.", "French-speaking visitors stumble on English, above all in buttons and forms; in Quebec, French must be at least as present."),
    fix: T("Traduire ces textes en français, en commençant par les boutons, liens et champs.", "Translate these texts into French, starting with buttons, links and fields."),
  },
  missing_counterpart: {
    level: "important",
    problem: T("Page {from} sans version {to} reliée.", "{from} page without a linked {to} version."),
    why: T("Le visiteur de l'autre langue ne trouve pas cette page.", "Visitors in the other language cannot find this page."),
    fix: T("Publier la version {to} et la relier par hreflang.", "Publish the {to} version and link it with hreflang."),
  },
  mixed_french_urls: {
    level: "improvement",
    problem: T("Les pages françaises n'ont pas toutes le même genre d'adresse.", "French pages do not all use the same kind of address."),
    why: T("Un modèle unique (/fr/) est plus clair pour les visiteurs et pour Google.", "One pattern (/fr/) is clearer for visitors and for Google."),
    fix: T("Choisir un dossier /fr/ et rediriger les anciennes adresses.", "Pick a /fr/ folder and redirect the old addresses."),
  },
  sitemap_missing: {
    level: "improvement",
    problem: T("Aucun plan du site (sitemap.xml) trouvé.", "No sitemap (sitemap.xml) found."),
    why: T("Le plan du site aide Google à trouver toutes les versions linguistiques.", "The sitemap helps Google find every language version."),
    fix: T("Publier /sitemap.xml et l'indiquer dans robots.txt.", "Publish /sitemap.xml and list it in robots.txt."),
    example: "Sitemap: https://exemple.ca/sitemap.xml",
  },
  sitemap_no_alternates: {
    level: "improvement",
    problem: T("Le plan du site ne déclare pas les versions linguistiques.", "The sitemap does not declare the language versions."),
    why: T("C'est une 2e source de hreflang, utile quand les pages sont nombreuses.", "It is a second hreflang source, useful when there are many pages."),
    fix: T("Ajouter des <xhtml:link> dans chaque <url> du plan du site (facultatif si le HTML les a déjà).", "Add <xhtml:link> to each sitemap <url> (optional if the HTML already has them)."),
    example:
      '<url>\n  <loc>https://exemple.ca/fr/</loc>\n  <xhtml:link rel="alternate" hreflang="fr-CA" href="https://exemple.ca/fr/"/>\n  <xhtml:link rel="alternate" hreflang="en-CA" href="https://exemple.ca/en/"/>\n</url>',
  },
  // ---- v3 : contenu non localisé, langue par section, sélecteur, redirections, accessibilité ----
  usd_on_canadian_page: {
    level: "important",
    problem: T("Des prix en dollars américains (USD) sur une page qui vise le Canada.", "US dollar (USD) prices on a page aimed at Canada."),
    why: T("Le client ne sait pas combien il paiera vraiment, et la conversion de devise freine l'achat.", "Customers can't tell what they will really pay, and currency conversion slows buying."),
    fix: T("Afficher les prix en dollars canadiens (CAD), ou préciser clairement la devise.", "Show prices in Canadian dollars (CAD), or state the currency clearly."),
    example: "29,99 $ CA",
  },
  english_price_format: {
    level: "improvement",
    problem: T("Prix écrits à l'anglaise ($29.99) sur une page française.", "Prices written the English way ($29.99) on a French page."),
    why: T("En français, le symbole se place après le montant, avec une virgule décimale.", "In French, the symbol goes after the amount, with a decimal comma."),
    fix: T("Écrire « 29,99 $ » sur les pages françaises (ou utiliser Intl.NumberFormat).", "Write « 29,99 $ » on French pages (or use Intl.NumberFormat)."),
    example: "new Intl.NumberFormat(\"fr-CA\", { style: \"currency\", currency: \"CAD\" }).format(29.99) // 29,99 $",
  },
  ambiguous_date: {
    level: "improvement",
    problem: T("Dates ambiguës comme 03/04/2027 : 3 avril ou 4 mars ?", "Ambiguous dates like 03/04/2027: April 3 or March 4?"),
    why: T("Le Québec, la France et les États-Unis ne lisent pas ces dates dans le même ordre.", "Quebec, France and the United States don't read these dates in the same order."),
    fix: T("Écrire le mois en lettres (3 avril 2027) ou utiliser le format AAAA-MM-JJ.", "Spell out the month (April 3, 2027) or use the YYYY-MM-DD format."),
  },
  imperial_units: {
    level: "improvement",
    problem: T("Unités impériales (lb, pi, mi, °F) sur une page d'un marché métrique.", "Imperial units (lb, ft, mi, °F) on a page for a metric market."),
    why: T("Au Canada et en Europe, la plupart des clients comprennent mieux les kilos, mètres et degrés Celsius.", "In Canada and Europe, most customers understand kilos, metres and degrees Celsius better."),
    fix: T("Donner la mesure métrique, avec l'impériale entre parenthèses si utile.", "Give the metric measure, with the imperial one in brackets if useful."),
    example: "5 kg (11 lb)",
  },
  european_terms_quebec: {
    level: "improvement",
    problem: T("Mots de France sur une page québécoise : {words}.", "France-French words on a Quebec page: {words}."),
    why: T("Au Québec, ces mots sonnent étrangers ; l'Office québécois de la langue française recommande d'autres termes.", "In Quebec these words sound foreign; the Office québécois de la langue française recommends other terms."),
    fix: T("Remplacer par : courriel, fin de semaine, infolettre, magasinage, stationnement.", "Replace with: courriel, fin de semaine, infolettre, magasinage, stationnement."),
  },
  foreign_phone: {
    level: "improvement",
    problem: T("Numéro de téléphone d'un autre pays ({number}) sur une page de ce marché.", "Phone number from another country ({number}) on a page for this market."),
    why: T("Un appel international coûte cher et freine le client.", "An international call is costly and puts customers off."),
    fix: T("Afficher un numéro local, ou indiquer clairement qu'il s'agit d'un numéro international.", "Show a local number, or say clearly that it is an international number."),
  },
  section_in_other_language: {
    level: "important",
    problem: T("Zones de la page dans une autre langue que la page : {sections}.", "Parts of the page in another language than the page: {sections}."),
    why: T("Un menu, un formulaire ou un pied de page dans l'autre langue donne l'impression d'un site à moitié traduit.", "A menu, form or footer in the other language makes the site feel half translated."),
    fix: T("Traduire ces zones, souvent communes à toutes les pages (gabarit, menu, pied de page).", "Translate these parts, often shared by every page (template, menu, footer)."),
  },
  switcher_missing: {
    level: "important",
    problem: T("Aucun sélecteur de langue visible sur l'accueil.", "No visible language switcher on the home page."),
    why: T("Le visiteur arrivé dans la mauvaise langue ne trouve pas l'autre version.", "Visitors who land in the wrong language can't find the other version."),
    fix: T("Ajouter un lien vers l'autre langue en haut de chaque page, avec le nom de la langue.", "Add a link to the other language at the top of every page, with the language name."),
    example: '<a href="https://exemple.ca/en/" hreflang="en" lang="en">English</a>',
  },
  switcher_flags: {
    level: "improvement",
    problem: T("Le sélecteur de langue utilise des drapeaux.", "The language switcher uses flags."),
    why: T("Un drapeau représente un pays, pas une langue : le français se parle au Québec, en France, en Belgique…", "A flag stands for a country, not a language: French is spoken in Quebec, France, Belgium…"),
    fix: T("Écrire le nom de chaque langue dans sa propre langue : Français, English.", "Write each language's name in that language: Français, English."),
  },
  switcher_codes_only: {
    level: "improvement",
    problem: T("Le sélecteur n'affiche que des codes (FR, EN).", "The switcher only shows codes (FR, EN)."),
    why: T("Les codes sont moins clairs pour les visiteurs et pour les lecteurs d'écran que les noms des langues.", "Codes are less clear than language names for visitors and screen readers."),
    fix: T("Afficher « Français / English », ou garder le code avec un nom complet pour les lecteurs d'écran.", "Show « Français / English », or keep the code with a full name for screen readers."),
    example: '<a href="/en/" hreflang="en" lang="en"><span aria-hidden="true">EN</span><span class="sr-only">English</span></a>',
  },
  switcher_no_lang_attr: {
    level: "improvement",
    problem: T("Les liens du sélecteur n'ont pas d'attribut lang ou hreflang.", "The switcher links have no lang or hreflang attribute."),
    why: T("Les lecteurs d'écran lisent « English » avec un accent français ; Google comprend moins bien le lien.", "Screen readers read « Français » with an English voice; Google understands the link less well."),
    fix: T("Ajouter lang et hreflang sur chaque lien de langue.", "Add lang and hreflang to each language link."),
    example: '<a href="https://exemple.ca/en/" hreflang="en" lang="en">English</a>',
  },
  auto_language_script: {
    level: "important",
    problem: T("Un script change la langue ou la page tout seul selon le navigateur.", "A script switches the language or page on its own based on the browser."),
    why: T("Le visiteur perd la page qu'il voulait, et les robots (qui n'ont pas de langue) peuvent ne jamais voir les autres versions.", "Visitors lose the page they wanted, and robots (which have no language) may never see the other versions."),
    fix: T("Proposer la langue avec un bandeau et laisser choisir (ex. NEXUS lang.js) au lieu de rediriger.", "Suggest the language with a banner and let people choose (e.g. NEXUS lang.js) instead of redirecting."),
    example: '<script src="https://noxel360.com/nexus/v1/lang.js" defer></script>',
  },
  accept_language_redirect: {
    level: "important",
    problem: T("Le site redirige selon la langue du navigateur ({fr} contre {en}).", "The site redirects based on the browser language ({fr} vs {en})."),
    why: T("Google visite sans langue précise : il peut ne voir qu'une version, et un visiteur ne peut plus choisir.", "Google visits without a set language: it may see only one version, and visitors can no longer choose."),
    fix: T("Servir la même page à tous et proposer la langue (bandeau, lien), ou rediriger seulement la racine avec un lien visible vers chaque version.", "Serve the same page to everyone and suggest the language (banner, link), or redirect the root only with a visible link to each version."),
  },
  rtl_missing_dir: {
    level: "critical",
    problem: T("Page en {lang} (écriture de droite à gauche) sans dir=\"rtl\".", "Page in {lang} (right-to-left script) without dir=\"rtl\"."),
    why: T("Le texte, la ponctuation et la mise en page s'affichent dans le mauvais sens.", "Text, punctuation and layout display in the wrong direction."),
    fix: T("Ajouter dir=\"rtl\" sur la balise <html> de ces pages.", "Add dir=\"rtl\" to the <html> tag of these pages."),
    example: '<html lang="{lang}" dir="rtl">',
  },
  hreflang_sources: {
    level: "info",
    problem: T("hreflang trouvé dans : {sources}.", "hreflang found in: {sources}."),
    why: T("Google lit le HTML, l'en-tête HTTP Link et le plan du site ; une seule source suffit si elle est complète.", "Google reads the HTML, the HTTP Link header and the sitemap; one complete source is enough."),
    fix: T("Garder les sources cohérentes entre elles.", "Keep the sources consistent with each other."),
  },
};

export function issue(code: string, ctx: Ctx = {}, extra: Partial<Issue> = {}): Issue {
  const d = DEFS[code];
  if (!d) throw new Error(`Unknown issue ${code}`);
  const tr = (t: T2): T2 => ({ fr: fill(t.fr, ctx, "fr"), en: fill(t.en, ctx, "en") });
  return {
    level: extra.level ?? d.level,
    code,
    ...(extra.page ? { page: extra.page } : {}),
    problem: tr(d.problem),
    why: tr(d.why),
    fix: tr(d.fix),
    ...(d.example ? { example: fill(d.example, ctx, "en") } : {}),
    ...(extra.examples ? { examples: extra.examples } : {}),
  };
}
