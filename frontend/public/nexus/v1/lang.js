/*!
 * NOXEL NEXUS — suggestion de langue pour le site d'un client (idée 14). v1.0.0
 *
 * <script src="https://noxel360.com/nexus/v1/lang.js" defer></script>
 *
 * Lit les balises <link rel="alternate" hreflang="…"> de la page. Si le
 * visiteur préfère une autre langue offerte par le site (langues du
 * navigateur, sinon le français au Québec), un petit bandeau propose la bonne
 * version. Rien d'autre :
 *   - aucun témoin, aucun appel réseau, aucune donnée envoyée à NOXEL ;
 *   - le refus est gardé dans sessionStorage (onglet en cours) seulement ;
 *   - le bandeau ne s'affiche jamais si la page n'a pas de hreflang.
 * Options (attributs du <script>) : data-position="bottom-right|bottom-left",
 * data-accent="#3ddc84".
 */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var KEY = "nexus-lang-dismissed";
  var script = document.currentScript;
  var position = (script && script.getAttribute("data-position")) || "bottom-right";
  var accent = (script && script.getAttribute("data-accent")) || "#3ddc84";
  if (!/^#[0-9a-fA-F]{3,8}$/.test(accent)) accent = "#3ddc84";

  function base(code) {
    return String(code || "").toLowerCase().split("-")[0];
  }

  function run() {
    try {
      if (window.sessionStorage && sessionStorage.getItem(KEY)) return;
    } catch (e) {
      /* stockage bloqué : on continue sans mémoire */
    }

    var pageLang = base(document.documentElement.getAttribute("lang"));
    var alternates = {};
    var links = document.querySelectorAll('link[rel~="alternate"][hreflang]');
    for (var i = 0; i < links.length; i++) {
      var hl = links[i].getAttribute("hreflang");
      var href = links[i].href;
      if (!hl || hl === "x-default" || !href) continue;
      var b = base(hl);
      if (!alternates[b]) alternates[b] = href;
    }
    var offered = Object.keys(alternates);
    if (!pageLang || offered.length < 2) return;

    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    var tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      tz = "";
    }
    var firstBase = base(langs[0]);
    // Québec : fuseau de Montréal, ou fuseau de Toronto avec un navigateur en français.
    var inQuebec = tz === "America/Montreal" || tz === "America/Blanc-Sablon" || (tz === "America/Toronto" && firstBase === "fr");

    var wanted = null;
    for (var j = 0; j < langs.length; j++) {
      var lb = base(langs[j]);
      if (lb === pageLang) return; // le visiteur lit déjà une langue qu'il préfère
      if (alternates[lb]) {
        wanted = lb;
        break;
      }
    }
    // Aucune langue du navigateur n'est offerte : au Québec, on propose le français.
    if (!wanted && inQuebec && alternates.fr) wanted = "fr";
    if (!wanted || wanted === pageLang) return;

    var target = alternates[wanted];
    try {
      if (new URL(target).origin !== location.origin) return; // jamais vers un autre site
    } catch (e) {
      return;
    }

    var name = wanted;
    try {
      name = new Intl.DisplayNames([wanted], { type: "language" }).of(wanted) || wanted;
    } catch (e) {
      /* ancien navigateur */
    }
    var TEXT = {
      fr: ["Cette page existe en français.", "Voir en français", "Fermer"],
      en: ["This page is also available in English.", "View in English", "Close"],
      es: ["Esta página también está disponible en español.", "Ver en español", "Cerrar"],
    };
    var t = TEXT[wanted] || ["This page is also available in " + name + ".", name, "Close"];

    var host = document.createElement("div");
    host.setAttribute("data-noxel-nexus", "lang");
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var side = position === "bottom-left" ? "left:16px;" : "right:16px;";
    var box = document.createElement("div");
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", t[0]);
    box.setAttribute("lang", wanted);
    box.setAttribute(
      "style",
      "position:fixed;bottom:16px;" + side +
        "z-index:2147483000;max-width:340px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;" +
        "padding:12px 14px;border-radius:12px;background:#1a1a1a;color:#f5f5f5;" +
        "font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);" +
        "border:1px solid " + accent + ";"
    );
    var msg = document.createElement("span");
    msg.textContent = t[0];
    msg.setAttribute("style", "flex:1 1 180px;");
    var go = document.createElement("a");
    go.href = target;
    go.textContent = t[1];
    go.setAttribute("hreflang", wanted);
    go.setAttribute(
      "style",
      "background:" + accent + ";color:#0b0b0b;font-weight:700;text-decoration:none;padding:8px 12px;border-radius:8px;"
    );
    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", t[2]);
    close.setAttribute(
      "style",
      "background:transparent;border:0;color:#f5f5f5;font-size:20px;line-height:1;cursor:pointer;padding:4px 6px;"
    );
    close.addEventListener("click", function () {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch (e) {
        /* rien */
      }
      host.remove();
    });
    box.appendChild(msg);
    box.appendChild(go);
    box.appendChild(close);
    root.appendChild(box);
    document.body.appendChild(host);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
