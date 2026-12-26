/**
 * NOXEL NEXUS — choix de la meilleure langue pour un visiteur.
 * Province d'abord (Québec → français), puis langues officielles du pays,
 * dans l'ordre des langues du navigateur. Partagé par le site, le service
 * NEXUS commun (/api/nexus/v1/resolve) et le script pour les sites clients.
 *
 * Fichier pur (aucun import) : copié tel quel dans backend/src/nexus/core/.
 */
export const SUBDIVISION_LANGUAGES = {
    "CA-QC": ["fr"],
    "CA-NB": ["en", "fr"],
    "CA-NU": ["en", "fr", "iu"],
    "CA-ON": ["en"],
    "CA-MB": ["en"],
    "CA-BC": ["en"],
    "CA-AB": ["en"],
    "CA-SK": ["en"],
    "CA-NS": ["en"],
    "CA-PE": ["en"],
    "CA-NL": ["en"],
    "CA-YT": ["en"],
    "CA-NT": ["en"],
    "US-CA": ["en", "es"],
    "US-TX": ["en", "es"],
    "US-FL": ["en", "es"],
    "US-NY": ["en", "es"],
};
const base = (code) => code.toLowerCase().split("-")[0];
export function resolveLanguage(input) {
    const fallback = input.fallback || "en";
    const sub = input.subdivision ? SUBDIVISION_LANGUAGES[input.subdivision.toUpperCase()] : undefined;
    let candidates = (sub && sub.length ? sub : input.countryLanguages || []).map(base);
    const available = (input.available || []).map(base);
    if (available.length)
        candidates = candidates.filter((c) => available.includes(c));
    if (candidates.length) {
        for (const lang of input.userLanguages || []) {
            const b = base(lang);
            if (candidates.includes(b))
                return b;
        }
        return candidates[0];
    }
    // Le pays ne donne rien d'utilisable : la première langue du navigateur que le site offre.
    for (const lang of input.userLanguages || []) {
        const b = base(lang);
        if (!available.length || available.includes(b))
            return b;
    }
    return available[0] || fallback;
}
