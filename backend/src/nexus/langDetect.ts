/**
 * NOXEL NEXUS — français ou anglais ? Estimation par mots outils, sans service
 * externe. Assez fiable pour un bloc de 3 mots ou plus ; en dessous, on ne
 * conclut pas (« unknown »). Sert à repérer le texte oublié dans l'autre
 * langue, pas à juger la qualité d'une traduction.
 */

const FR = new Set(
  ("le la les un une des du de d l au aux et ou mais donc car ni que qui quoi dont où ce cet cette ces " +
    "mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs je tu il elle nous vous ils elles on " +
    "est sont être avoir a ont avec pour par sur sous dans en chez sans plus moins très aussi pas ne " +
    "y se sa si comme tout tous toute toutes même entre vers depuis pendant après avant ici voici voilà " +
    "accueil connexion inscription panier commander acheter ajouter envoyer rechercher retour suivant " +
    "précédent fermer ouvrir voir lire nous joindre courriel téléphone adresse prix gratuit compte " +
    "politique confidentialité conditions utilisation livraison paiement merci bienvenue découvrir " +
    "en savoir plus contactez-nous à propos services produits commande facture")
    .split(/\s+/)
);

const EN = new Set(
  ("the a an and or but so because of to in on at by for with from into about as is are was were be been " +
    "being have has had do does did not no yes this that these those it its we you they he she our your " +
    "their my his her them us there here what which who whom when where why how all any each more most " +
    "some such than too very can will just should would could may might must " +
    "home login sign up signin signup cart checkout buy add send search back next previous close open " +
    "view read contact us email phone address price free account privacy policy terms use shipping " +
    "payment thanks thank welcome discover learn more about services products order invoice submit " +
    "subscribe get started now book shop online store download pay quote request free trial " +
    "follow share watch call today our team news blog careers support help faq")
    .split(/\s+/)
);

/** Lettres qui n'existent pas en anglais courant. */
const FR_LETTERS = /[éèêëàâîïôûùüçœ]/i;

export type Lang = "fr" | "en" | "unknown";

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, " ")
    .split(/[^a-zàâäéèêëîïôöûùüÿçœæ-]+/i)
    .filter(Boolean);
}

export function detectLang(text: string): Lang {
  const list = words(text);
  if (list.length < 3) {
    // Boutons et liens courts (« Book now », « Ajouter au panier ») : on
    // conclut seulement si aucun mot ne penche vers l'autre langue.
    if (list.length >= 1 && FR_LETTERS.test(text)) return "fr";
    const fr = list.filter((w) => FR.has(w)).length;
    const en = list.filter((w) => EN.has(w)).length;
    if (en >= 1 && fr === 0) return "en";
    if (fr >= 1 && en === 0) return "fr";
    return "unknown";
  }
  let fr = 0;
  let en = 0;
  for (const w of list) {
    if (FR.has(w)) fr++;
    if (EN.has(w)) en++;
  }
  if (FR_LETTERS.test(text)) fr += 1.5;
  if (fr === 0 && en === 0) return "unknown";
  if (fr >= en * 1.5 && fr >= 1) return "fr";
  if (en >= fr * 1.5 && en >= 1) return "en";
  return "unknown";
}
