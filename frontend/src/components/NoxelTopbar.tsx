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
  const openInApp = (url: string) => {
    if (!/^\/(dashboard|nexus|privacy|terms|app)(\/|$|\?)/.test(url)) return false;
    go(url);
    return true;
  };
  const [navOpen, setNavOpen] = useState(false);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setNavOpen(false); };
    const onDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [navOpen]);

  const current = (p: string) => (pathname === p || pathname.startsWith(p + "/") ? "page" : undefined);

  return (
    <header ref={barRef} className="nx-bar">
      <Link to="/dashboard" className="nx-bar__brand" aria-label="NOXEL360">
        <img src="/logos/NOXEL_360_LOGO.svg" alt="NOXEL360" className="nx-bar__logo" />
      </Link>

      <nav id="nx-360-nav" className="nx-bar__nav" data-open={navOpen} aria-label="NOXEL360">
        <Link to="/dashboard" className="nx-nav" aria-current={current("/dashboard")} onClick={() => setNavOpen(false)}>{t("dashboard.title")}</Link>
        {NEXUS_ENABLED && <Link to="/nexus" className="nx-nav" aria-current={current("/nexus")} onClick={() => setNavOpen(false)}>NOXEL NEXUS</Link>}
        <a href="/learn/" className="nx-nav">{t("landing.nav.learn")}</a>
        <a href="/blog/" className="nx-nav">{t("landing.nav.blog")}</a>
        <a href={language === "fr" ? "/pricing/fr/" : "/pricing/"} className="nx-nav">{t("landing.nav.pricing")}</a>
        <a href={language === "fr" ? "/team/fr/" : "/team/"} className="nx-nav">{t("landing.nav.team")}</a>
      </nav>

      {/* NX360, personnage de NOXEL360 (comme Noxel, Alfred et Chroma sur les autres sites) */}
      <img src="/nx360-header.webp" alt="NX360, NOXEL360" className="nx-bar__mascot" width={166} height={300} />

      <div className="nx-bar__right">
        <NxSearch lang={language} navigate={openInApp} />
        <HeaderLanguage />
        <UserMenu />
        <button type="button" className="nx-bar__burger" aria-label="Menu" aria-expanded={navOpen} aria-controls="nx-360-nav" onClick={() => setNavOpen(o => !o)}>
          <span aria-hidden="true">{navOpen ? "✕" : "☰"}</span>
        </button>
      </div>
    </header>
  );
}
