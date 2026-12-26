import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import HeaderLanguage from "./HeaderLanguage";
import UserMenu from "./UserMenu";
import NxSearch from "./NxSearch";
import { useI18n } from "../useI18n";
import { NEXUS_ENABLED } from "../app/modules/features";
/**
 * En-tête commun NOXEL (noxel-shell.css), sur le modèle de NOXEL SEO :
 * logo · menu · personnage · recherche · langue · compte. Même barre que NOXEL FORGE et NOXEL SPECTRA.
 */
export default function NoxelTopbar() {
    const { t, language } = useI18n();
    const { pathname } = useLocation();
    const go = useNavigate();
    // Pages de l'app ouvertes sans recharger ; /learn, /blog, /pricing et /team sont des pages statiques
    const openInApp = (url) => {
        if (!/^\/(dashboard|nexus|privacy|terms|app)(\/|$|\?)/.test(url))
            return false;
        go(url);
        return true;
    };
    const [navOpen, setNavOpen] = useState(false);
    const barRef = useRef(null);
    useEffect(() => {
        if (!navOpen)
            return;
        const onKey = (e) => { if (e.key === "Escape")
            setNavOpen(false); };
        const onDown = (e) => {
            if (barRef.current && !barRef.current.contains(e.target))
                setNavOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
    }, [navOpen]);
    const current = (p) => (pathname === p || pathname.startsWith(p + "/") ? "page" : undefined);
    return (_jsxs("header", { ref: barRef, className: "nx-bar", children: [_jsx(Link, { to: "/dashboard", className: "nx-bar__brand", "aria-label": "NOXEL360", children: _jsx("img", { src: "/logos/NOXEL_360_LOGO.svg", alt: "NOXEL360", className: "nx-bar__logo" }) }), _jsxs("nav", { id: "nx-360-nav", className: "nx-bar__nav", "data-open": navOpen, "aria-label": "NOXEL360", children: [_jsx(Link, { to: "/dashboard", className: "nx-nav", "aria-current": current("/dashboard"), onClick: () => setNavOpen(false), children: t("dashboard.title") }), NEXUS_ENABLED && _jsx(Link, { to: "/nexus", className: "nx-nav", "aria-current": current("/nexus"), onClick: () => setNavOpen(false), children: "NOXEL NEXUS" }), _jsx("a", { href: "/learn/", className: "nx-nav", children: t("landing.nav.learn") }), _jsx("a", { href: "/blog/", className: "nx-nav", children: t("landing.nav.blog") }), _jsx("a", { href: language === "fr" ? "/pricing/fr/" : "/pricing/", className: "nx-nav", children: t("landing.nav.pricing") }), _jsx("a", { href: language === "fr" ? "/team/fr/" : "/team/", className: "nx-nav", children: t("landing.nav.team") })] }), _jsx("img", { src: "/nx360-header.webp", alt: "NX360, NOXEL360", className: "nx-bar__mascot", width: 166, height: 300 }), _jsxs("div", { className: "nx-bar__right", children: [_jsx(NxSearch, { lang: language, navigate: openInApp }), _jsx(HeaderLanguage, {}), _jsx(UserMenu, {}), _jsx("button", { type: "button", className: "nx-bar__burger", "aria-label": "Menu", "aria-expanded": navOpen, "aria-controls": "nx-360-nav", onClick: () => setNavOpen(o => !o), children: _jsx("span", { "aria-hidden": "true", children: navOpen ? "✕" : "☰" }) })] })] }));
}
