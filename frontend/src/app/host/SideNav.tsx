import { NavLink } from "react-router-dom";
import { useModulesIndex } from "../modules/useModulesIndex";
import { HudButton } from "@/components/hud/HudButton";
import { useI18n } from "@/useI18n";

/**
 * NOXEL360 — SideNav (Module Host)
 * External modules (NOXEL SEO, NOXEL FORGE) open their real domain in a new
 * tab. Internal modules (NOXEL NEXUS) use React Router navigation.
 */
export function SideNav() {
  const items = useModulesIndex();
  const { t, language } = useI18n();
  const fr = language === "fr";

  return (
    <nav style={{ minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div className="nav-group" aria-label="Modules">
        {items.map((m) => {
          const badge = (m.status ?? "missing").toUpperCase();

          const pillClass =
            badge === "READY"
              ? "pill pill--live"
              : badge === "CORE"
              ? "pill pill--core"
              : badge === "SOON"
              ? "pill pill--soon"
              : badge === "BETA"
              ? "pill pill--beta"
              : "pill pill--pro";

          const pillLabel =
            badge === "READY" ? (fr ? "EN LIGNE" : "LIVE") : badge === "CORE" ? "CORE" : badge === "SOON" ? "SOON" : badge === "BETA" ? "BETA" : "PRO";

          const content = (
            <>
              <div className="nav-row">
                <div className="nav-title">{m.name}</div>
                <span className={pillClass}>{pillLabel}</span>
              </div>
              <div className="nav-sub">{fr && m.promiseFr ? m.promiseFr : m.promise}</div>
            </>
          );

          if (m.external) {
            return (
              <a
                key={m.key}
                href={m.route}
                target="_blank"
                rel="noopener"
                className="nav-item"
                style={{ display: "block", textDecoration: "none" }}
              >
                {content}
              </a>
            );
          }

          return (
            <NavLink
              key={m.key}
              to={m.route}
              className={({ isActive }) => `nav-item ${isActive ? "is-active" : ""}`}
              style={{ display: "block", textDecoration: "none" }}
            >
              {content}
            </NavLink>
          );
        })}
      </div>

      <HudButton
        action="continue"
        compact
        label={t("dashboard.sidenav.upgrade")}
        style={{ marginTop: 12 }}
        onClick={() => {
          window.location.href = document.documentElement.lang === "fr" ? "/pricing/fr/" : "/pricing/index.html";
        }}
      />
    </nav>
  );
}
