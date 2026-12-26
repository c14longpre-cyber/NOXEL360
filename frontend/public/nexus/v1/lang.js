/*!
 * NOXEL NEXUS — suggestion de langue pour le site d'un client (idée 14). v1.1.0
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
 *
 * Options (attributs du <script>) :
 *   data-position="bottom-right|bottom-left|top-right|top-left"
 *   data-accent="#3ddc84"
 *   data-languages="fr,en"      seules ces langues sont proposées
 *   data-default-lang="fr"      langue proposée quand aucune langue du
 *                               navigateur n'est offerte
 *   data-detect="auto|browser|off"
 *                               auto : langues du navigateur + fuseau du
 *                               Québec (défaut) ; browser : langues du
 *                               navigateur seulement ; off : aucune
 *                               détection, seule data-default-lang compte
 *   data-delay="1500"           attente en millisecondes (max 30000)
 *   data-mobile="off"           jamais sur les petits écrans (< 768 px)
 *   data-exclude="/panier,/checkout/*"
 *                               pages où le bandeau ne s'affiche jamais
 * Sur une page précise : <meta name="nexus-lang" content="off"> ou
 * <html data-nexus-lang="off"> désactive le bandeau.
 */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var KEY = "nexus-lang-dismissed";
  var script = document.currentScript;
  function opt(name) {
    var v = script && script.getAttribute("data-" + name);
    return v == null ? "" : String(v).trim();
  }
  var position = opt("position") || "bottom-right";
  if (!/^(bottom|top)-(left|right)$/.test(position)) position = "bottom-right";
  var accent = opt("accent") || "#3ddc84";
  if (!/^#[0-9a-fA-F]{3,8}$/.test(accent)) accent = "#3ddc84";
  var allowed = opt("languages")
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(function (c) {
      return c.split("-")[0];
    });
  var defaultLang = opt("default-lang").toLowerCase().split("-")[0];
  var detect = opt("detect").toLowerCase() || "auto";
  if (detect !== "browser" && detect !== "off") detect = "auto";
  var delay = parseInt(opt("delay"), 10);
  delay = isFinite(delay) && delay > 0 ? Math.min(delay, 30000) : 0;
  var noMobile = opt("mobile").toLowerCase() === "off";
  var exclude = opt("exclude")
    .split(",")
    .map(function (p) {
      return p.trim();
    })
    .filter(Boolean);

  function base(code) {
    return String(code || "").toLowerCase().split("-")[0];
  }

  function pathMatches(path, pattern) {
    if (pattern.charAt(pattern.length - 1) === "*") return path.indexOf(pattern.slice(0, -1)) === 0;
    return path === pattern || path === pattern.replace(/\/$/, "") || path === pattern + "/";
  }

  function disabledHere() {
    var html = document.documentElement;
    if (html && html.getAttribute && html.getAttribute("data-nexus-lang") === "off") return true;
    var meta = document.querySelector && document.querySelector('meta[name="nexus-lang"]');
    if (meta && String(meta.getAttribute("content") || "").toLowerCase() === "off") return true;
    var path = (window.location && location.pathname) || "/";
    for (var i = 0; i < exclude.length; i++) if (pathMatches(path, exclude[i])) return true;
    if (noMobile) {
      try {
        if (window.matchMedia && window.matchMedia("(max-width: 767px)").matches) return true;
      } catch (e) {
        /* rien */
      }
    }
    return false;
  }

  function run() {
    if (disabledHere()) return;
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
      if (allowed.length && allowed.indexOf(b) < 0) continue;
      if (!alternates[b]) alternates[b] = href;
    }
    var offered = Object.keys(alternates);
    if (!pageLang || offered.length < 1 || (offered.length < 2 && !alternates[defaultLang])) return;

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
    if (detect !== "off") {
      for (var j = 0; j < langs.length; j++) {
        var lb = base(langs[j]);
        if (lb === pageLang) return; // le visiteur lit déjà une langue qu'il préfère
        if (alternates[lb]) {
          wanted = lb;
          break;
        }
      }
    }
    // Aucune langue du navigateur n'est offerte : langue par défaut du site,
    // sinon (détection auto) le français au Québec.
    if (!wanted && defaultLang && alternates[defaultLang]) wanted = defaultLang;
    if (!wanted && detect === "auto" && inQuebec && alternates.fr) wanted = "fr";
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
    var side = (position.indexOf("left") > 0 ? "left:16px;" : "right:16px;") + (position.indexOf("top") === 0 ? "top:16px;" : "bottom:16px;");
    var box = document.createElement("div");
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", t[0]);
    box.setAttribute("lang", wanted);
    box.setAttribute(
      "style",
      "position:fixed;" + side +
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

  function start() {
    if (delay) setTimeout(run, delay);
    else run();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
