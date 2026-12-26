/**
 * NOXEL360 — Interrupteurs des modules
 *
 * NOXEL NEXUS est caché tant qu'il n'est pas terminé (décision de Christian, 26 déc. 2026) :
 * il n'affichait qu'une carte et un choix de langue. Son code reste en place.
 *
 * Pour le rallumer : mettre NEXUS_ENABLED à true (ici et dans features.js), lancer
 * `npm run seo:pages` dans frontend/ (remet /nexus dans sitemap-core.xml), puis pousser.
 * Il revient alors dans le menu latéral, les cartes du tableau de bord, la barre du haut,
 * la page d'accueil, et la route /nexus s'ouvre de nouveau.
 *
 * Quand NEXUS_ENABLED est false, /nexus renvoie vers /dashboard.
 * Ne pas confondre avec le sélecteur de langue de la barre du haut (HeaderLanguage),
 * présent sur tous les sites : lui reste toujours affiché.
 */
export const NEXUS_ENABLED: boolean = false;
