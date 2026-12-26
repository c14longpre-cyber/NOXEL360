import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LOGO_BY_ID } from "@/app/modules/logos";
import { useModulesIndex } from "../modules/useModulesIndex";
import { NEXUS_ENABLED } from "../modules/features";
import NoxelTopbar from "@/components/NoxelTopbar";
import TranslationStatusBanner from "@/components/TranslationStatusBanner";
import { useI18n } from "@/useI18n";
import { HudLink } from "@/components/hud/HudButton";
import { HudRouteLink } from "@/components/hud/HudRouteLink";
import { hudLabel } from "@/components/hud/hudLabel";

export default function DashboardHome() {
  const tier: "bronze" | "silver" | "gold" | "platinum" | "diamond" = "diamond";
  const nav = useNavigate();
  const modules = useModulesIndex();
  const { t, language } = useI18n();
  const fr = language === "fr";
  const tr = (en: string, f: string) => (fr ? f : en);

  const [activeKey, setActiveKey] = useState<string>(NEXUS_ENABLED ? "nexus" : "seo");

  // Titre de l'onglet : même texte que dashboard.html (scripts/route-pages.mjs). Sans lui, une visite
  // à /nexus renvoyée ici gardait le titre de nexus.html.
  useEffect(() => {
    document.title = "NOXEL360 Dashboard — NOXEL SEO, FORGE, SPECTRA & MARKETING";
  }, []);

  useEffect(() => {
    document.body.style.overflow = "auto";
    return () => { document.body.style.overflow = "hidden"; };
  }, []);

  function openModule(key: string, route: string, external?: boolean) {
    setActiveKey(key);
    if (external) {
      // Sans noreferrer : le relais du choix de confidentialité a besoin de la page d’origine (NOXEL Consent).
      window.open(window.NoxelConsent?.relayUrl?.(route) ?? route, "_blank", "noopener");
    } else {
      nav(route);
    }
  }

  const onCardKeyDown = (
    e: React.KeyboardEvent<HTMLElement>,
    key: string,
    route: string,
    external?: boolean
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModule(key, route, external);
    }
  };

  return (
    <div className="noxel-app" data-tier={tier}>
      <NoxelTopbar />

      <TranslationStatusBanner />

      <div className="noxel-body">
        <aside className="noxel-sidenav">
          <div className="nav-group" aria-label="Modules">
            {modules.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`nav-item ${m.key === activeKey ? "is-active" : ""}`}
                onClick={() => openModule(m.key, m.route, m.external)}
              >
                <div className="nav-row">
                  <div className="nav-title">{m.name}</div>
                  <span
                    className={`pill pill--${
                      m.status === "ready" ? "live" : m.status
                    }`}
                  >
                    {m.status === "ready" ? tr("LIVE", "EN LIGNE") : m.status.toUpperCase()}
                  </span>
                </div>
                <div className="nav-sub">{fr && m.promiseFr ? m.promiseFr : m.promise}</div>
              </button>
            ))}
          </div>

          <HudRouteLink to="/pricing" action="continue" compact className="sidenav-hud" label={hudLabel(t("dashboard.sidenav.upgrade"))} />
        </aside>

        <main className="noxel-main">
          <section
            className="noxel-landing"
            aria-label={t("dashboard.hero.modulesHeading")}
          >
            <div className="nx-bg-glow" aria-hidden="true">
              <span className="nx-glow nx-glow--green"></span>
              <span className="nx-glow nx-glow--purple"></span>
              <span className="nx-glow nx-glow--blue"></span>
            </div>

            <div className="nx-wrap">
              <header className="nx-hero">
                <div className="nx-hero__brand">
                  <div className="nx-logo" aria-hidden="true">
                    <img
                      src={LOGO_BY_ID["360"]}
                      alt=""
                      loading="lazy"
                      className="nx-logo__img"
                    />
                    <span className="nx-logo__color" aria-hidden="true" />
                  </div>

                  <div className="nx-hero__text">
                    <div className="nx-kicker">NOXEL360</div>
                    <h1 className="nx-title">{t("dashboard.hero.title")}</h1>
                    <p className="nx-subtitle">{t("dashboard.hero.subtitle")}</p>

                                      <div
                      className="nx-section-head"
                      id="modules"
                      style={{ marginTop: 18 }}
                    >
                      <h2 className="nx-h2">
                        {t("dashboard.hero.modulesHeading")}
                      </h2>
                      <p className="nx-lead">{t("dashboard.hero.modulesLead")}</p>
                    </div>
                  </div>
                 <img
                    src="/NX360-transparent.avif"
                    alt={tr("NX360, your NOXEL360 companion", "NX360, votre compagnon NOXEL360")}
                    loading="lazy"
                    style={{
                      width: 380,
                      height: "auto",
                      marginLeft: "auto",
                      flexShrink: 0,
                      opacity: 0.95,
                      alignSelf: "flex-start",
                    }}
                  />
                </div>
              <section aria-label={tr("About NOXEL360", "À propos de NOXEL360")} style={{ maxWidth: 760, margin: "0 auto 32px", color: "rgba(255,255,255,0.7)", fontSize: 15, lineHeight: 1.7 }}>
                <p>{(NEXUS_ENABLED
                  ? tr("NOXEL360 is a modular platform built around five modules, each on its own site and linked from this dashboard.", "NOXEL360 est une plateforme modulaire bâtie autour de cinq modules, chacun sur son propre site et relié à ce tableau de bord.")
                  : tr("NOXEL360 is a modular platform built around four modules, each on its own site and linked from this dashboard.", "NOXEL360 est une plateforme modulaire bâtie autour de quatre modules, chacun sur son propre site et relié à ce tableau de bord."))}</p>
                <p><strong style={{ color: "#fff" }}>NOXEL SEO</strong> {tr("provides automated site audits, technical and content scoring, AI-powered fix suggestions, and search visibility tracking — including integration with Google Search Console for real impressions, clicks, and query data. It's built for solopreneurs and small teams who need enterprise-grade SEO tooling without the enterprise price tag.", "fait des audits de site automatiques, note la technique et le contenu, propose des corrections avec l'IA et suit votre visibilité dans la recherche, avec la Google Search Console pour les vraies impressions, les clics et les requêtes. Il est fait pour les travailleurs autonomes et les petites équipes qui veulent des outils SEO de haut niveau sans le prix des grandes entreprises.")}</p>
                <p><strong style={{ color: "#fff" }}>NOXEL FORGE</strong> {tr("is a verified backlink exchange network. Members submit real sites in exchange for reviewed, quality backlinks — every submission is screened by an AI reviewer against spam, thin content, and off-niche criteria before approval, keeping the network free of low-quality link farms.", "est un réseau d'échange de liens vérifiés. Les membres inscrivent de vrais sites en échange de liens de qualité, révisés : chaque inscription est examinée par une IA (pourriel, contenu trop mince, sujet hors créneau) avant d'être acceptée, pour garder le réseau libre des fermes de liens.")}</p>
                {NEXUS_ENABLED && (
                  <p><strong style={{ color: "#fff" }}>NOXEL NEXUS</strong> {tr("is the language and region intelligence engine underneath the ecosystem — detecting a visitor's language, region, and cultural context to adapt content and experience automatically across NOXEL360's products.", "est le moteur d'intelligence des langues et des régions sous l'écosystème : il reconnaît la langue, la région et le contexte culturel d'un visiteur pour adapter le contenu et l'expérience dans les produits NOXEL360.")}</p>
                )}
                <p><strong style={{ color: "#fff" }}>NOXEL SPECTRA</strong> {tr("prepares images and videos for the web: convert, compress, resize, remove backgrounds and vectorize, free to start.", "prépare les images et les vidéos pour le Web : convertir, compresser, redimensionner, retirer l'arrière-plan et vectoriser, gratuit pour commencer.")}</p>
                <p><strong style={{ color: "#fff" }}>NOXEL MARKETING</strong> {tr("builds a practical 30-day marketing plan from your real website, free to start with the Bronze plan.", "bâtit un plan marketing pratique de 30 jours à partir de votre vrai site, gratuit pour commencer avec le forfait Bronze.")}</p>
                <p>{(NEXUS_ENABLED
                  ? tr("Together, they form a connected toolkit: search optimization, link building, language intelligence, image and video tools, and a practical marketing plan.", "Ensemble, ils forment une boîte à outils reliée : optimisation pour la recherche, création de liens, intelligence des langues, outils d'images et de vidéo, et un plan marketing pratique.")
                  : tr("Together, they form a connected toolkit: search optimization, link building, image and video tools, and a practical marketing plan.", "Ensemble, ils forment une boîte à outils reliée : optimisation pour la recherche, création de liens, outils d'images et de vidéo, et un plan marketing pratique."))}</p>
              </section>

              </header>

              <div className={`nx-grid ${modules.length === 5 ? "nx-grid--5" : "nx-grid--4"}`}>
                {modules.map((m) => (
                  <article
                    key={m.key}
                    className={[
                      "nx-card",
                      m.key === "nexus" ? "nx-card--highlight" : "",
                      m.key === activeKey ? "nx-card--active" : "",
                    ].join(" ")}
                    onClick={() => openModule(m.key, m.route, m.external)}
                    onKeyDown={(e) => onCardKeyDown(e, m.key, m.route, m.external)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${t("common.open")} ${m.name}`}
                  >
                    <div className="nx-card__top">
                      <img
                        src={LOGO_BY_ID[m.key] || LOGO_BY_ID["360"]}
                        alt=""
                        style={{ width: 40, height: 40, objectFit: "contain" }}
                        loading="lazy"
                      />
                      <span
                        className={[
                          "nx-badge",
                          m.status === "ready" ? "nx-badge--live" : "",
                          m.status === "core" ? "nx-badge--core" : "",
                          m.status === "soon" ? "nx-badge--soon" : "",
                          m.status === "beta" ? "nx-badge--beta" : "",
                        ].join(" ")}
                      >
                        {m.status === "ready" ? tr("LIVE", "EN LIGNE") : m.status.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="nx-card__title">{m.name}</h3>
                    <p className="nx-card__text">{fr && m.promiseFr ? m.promiseFr : m.promise}</p>

                    {m.external ? (
                      <HudLink
                        action="open-project"
                        compact
                        className="nx-card__hud"
                        label={hudLabel(t("dashboard.card.open"))}
                        href={m.route}
                        target="_blank"
                        rel="noopener"
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <HudRouteLink
                        action="open-project"
                        compact
                        className="nx-card__hud"
                        label={hudLabel(t("dashboard.card.open"))}
                        to={m.route}
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
                    <footer style={{ borderTop: "1px solid rgba(255,255,255,0.08)", marginTop: 48, padding: "32px 0", textAlign: "center", fontSize: 13, color: "rgba(255,255,255,0.55)" }}>
            <p style={{ maxWidth: 720, margin: "0 auto 16px", lineHeight: 1.6 }}>
              {(NEXUS_ENABLED
                ? tr("NOXEL360 connects NOXEL SEO, NOXEL FORGE, NOXEL NEXUS, NOXEL SPECTRA and NOXEL MARKETING in one dashboard.", "NOXEL360 relie NOXEL SEO, NOXEL FORGE, NOXEL NEXUS, NOXEL SPECTRA et NOXEL MARKETING dans un seul tableau de bord.")
                : tr("NOXEL360 connects NOXEL SEO, NOXEL FORGE, NOXEL SPECTRA and NOXEL MARKETING in one dashboard.", "NOXEL360 relie NOXEL SEO, NOXEL FORGE, NOXEL SPECTRA et NOXEL MARKETING dans un seul tableau de bord."))}
            </p>
            <nav aria-label={tr("Site links", "Liens du site")} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, marginBottom: 14 }}>
              <a href="https://noxelseo.com" style={{ color: "#3ddc84", textDecoration: "none" }}>NOXEL SEO</a>
              <a href="https://noxelforge.com" style={{ color: "#3ddc84", textDecoration: "none" }}>NOXEL FORGE</a>
              {NEXUS_ENABLED && <Link to="/nexus" style={{ color: "#3ddc84", textDecoration: "none" }}>NOXEL NEXUS</Link>}
              <a href="/learn" style={{ color: "#3ddc84", textDecoration: "none" }}>{tr("Learn", "Apprendre")}</a>
              <Link to="/app/account" style={{ color: "rgba(255,255,255,0.55)", textDecoration: "none" }}>{tr("Account", "Compte")}</Link>
              <Link to="/privacy" style={{ color: "rgba(255,255,255,0.55)", textDecoration: "none" }}>{tr("Privacy", "Confidentialité")}</Link>
              <Link to="/terms" style={{ color: "rgba(255,255,255,0.55)", textDecoration: "none" }}>{tr("Terms", "Conditions")}</Link>
              <button type="button" data-noxel-consent-settings style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer", color: "rgba(255,255,255,0.55)" }}>{t("consent.settings")}</button>
            </nav>
            <p style={{ margin: 0 }}>{tr("© 2026 NOXEL360. All rights reserved.", "© 2026 NOXEL360. Tous droits réservés.")}</p>
          </footer>
        </main>
      </div>
    </div>
  );
}
