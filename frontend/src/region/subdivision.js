/**
 * NOXEL NEXUS — province ou territoire du visiteur, deviné sans appel réseau.
 *
 * Seul le Canada est couvert : c'est là que la langue change d'une province à
 * l'autre (Québec en français, Nouveau-Brunswick bilingue, Nunavut avec
 * l'inuktitut). Le fuseau horaire du navigateur suffit le plus souvent.
 * Exception : le Québec et l'Ontario partagent America/Toronto ; un navigateur
 * en français (fr-CA ou fr) sur ce fuseau est alors compté au Québec.
 *
 * Résultat au format ISO 3166-2 (ex. "CA-QC"), ou null quand on ne sait pas.
 * C'est une estimation : elle sert seulement à proposer une langue.
 */
const CANADA_BY_TIMEZONE = {
    "America/Montreal": "CA-QC",
    "America/Blanc-Sablon": "CA-QC",
    "America/Toronto": "CA-ON",
    "America/Nipigon": "CA-ON",
    "America/Thunder_Bay": "CA-ON",
    "America/Atikokan": "CA-ON",
    "America/Moncton": "CA-NB",
    "America/Halifax": "CA-NS",
    "America/Glace_Bay": "CA-NS",
    "America/St_Johns": "CA-NL",
    "America/Goose_Bay": "CA-NL",
    "America/Winnipeg": "CA-MB",
    "America/Rainy_River": "CA-MB",
    "America/Regina": "CA-SK",
    "America/Swift_Current": "CA-SK",
    "America/Edmonton": "CA-AB",
    "America/Vancouver": "CA-BC",
    "America/Creston": "CA-BC",
    "America/Dawson_Creek": "CA-BC",
    "America/Fort_Nelson": "CA-BC",
    "America/Whitehorse": "CA-YT",
    "America/Dawson": "CA-YT",
    "America/Yellowknife": "CA-NT",
    "America/Inuvik": "CA-NT",
    "America/Iqaluit": "CA-NU",
    "America/Pangnirtung": "CA-NU",
    "America/Rankin_Inlet": "CA-NU",
    "America/Resolute": "CA-NU",
    "America/Cambridge_Bay": "CA-NU",
};
function browserTimezone() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    }
    catch {
        return null;
    }
}
function browserLanguages() {
    if (typeof navigator === "undefined")
        return [];
    if (navigator.languages?.length)
        return navigator.languages;
    return navigator.language ? [navigator.language] : [];
}
/**
 * Devine la subdivision (province) du visiteur pour un pays donné.
 * Arguments facultatifs pour les tests ; par défaut, ceux du navigateur.
 */
export function detectSubdivision(countryIso2, timezone = browserTimezone(), languages = browserLanguages()) {
    if (countryIso2.toUpperCase() !== "CA" || !timezone)
        return null;
    const byZone = CANADA_BY_TIMEZONE[timezone];
    if (!byZone)
        return null;
    if (byZone === "CA-ON") {
        const first = (languages[0] || "").toLowerCase();
        if (first === "fr" || first.startsWith("fr-"))
            return "CA-QC";
    }
    return byZone;
}
