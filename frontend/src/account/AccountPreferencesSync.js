/**
 * NOXEL NEXUS — langue et région gardées avec le compte NOXEL360.
 *
 * À la connexion : si le compte a déjà une langue ou une région, on les
 * applique (elles suivent l'usager d'un appareil à l'autre) ; sinon on garde
 * celles du navigateur dans le compte. Ensuite, chaque changement fait pendant
 * la connexion est enregistré. Sans connexion, rien n'est envoyé : le choix
 * reste dans le navigateur, comme avant.
 *
 * Les autres sites NOXEL (SEO, FORGE, SPECTRA, MARKETING) ont encore leur
 * propre compte : ils ne lisent pas ce choix tant que la connexion unique
 * n'existe pas.
 */
import { useEffect, useRef } from "react";
import { useAuthStore } from "../auth/AuthStore";
import { useLanguage } from "../language/LanguageStore";
import { useRegion } from "../region/RegionStore";
export default function AccountPreferencesSync() {
    const { user, savePreferences } = useAuthStore();
    const { language, setLanguage } = useLanguage();
    const { region, setRegion } = useRegion();
    const syncedFor = useRef(null);
    // 1. Arrivée d'un compte : le compte gagne s'il a déjà un choix.
    useEffect(() => {
        if (!user) {
            syncedFor.current = null;
            return;
        }
        if (syncedFor.current === user.id)
            return;
        syncedFor.current = user.id;
        const missing = {};
        if (user.preferredLanguage)
            setLanguage(user.preferredLanguage);
        else
            missing.language = language;
        if (user.preferredRegion)
            setRegion(user.preferredRegion);
        else
            missing.region = region;
        if (missing.language || missing.region)
            void savePreferences(missing);
        // Volontairement seulement à l'arrivée d'un compte.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);
    // 2. Changement pendant la connexion : on l'enregistre.
    useEffect(() => {
        if (!user || syncedFor.current !== user.id)
            return;
        const patch = {};
        if (user.preferredLanguage && language !== user.preferredLanguage)
            patch.language = language;
        if (user.preferredRegion && region !== user.preferredRegion)
            patch.region = region;
        if (!patch.language && !patch.region)
            return;
        const timer = window.setTimeout(() => void savePreferences(patch), 600);
        return () => window.clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language, region, user?.preferredLanguage, user?.preferredRegion]);
    return null;
}
