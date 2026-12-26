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
