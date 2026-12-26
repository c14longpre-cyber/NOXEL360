// NOXEL NEXUS — vérificateur bilingue, sans réseau (lancé par `npm test`, après tsc).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { analyse, pageLanguage } = require("../dist/nexus/bilingualCheck.js");
const { scanHtml } = require("../dist/nexus/htmlScan.js");
const { detectLang } = require("../dist/nexus/langDetect.js");
const { isPublicAddress, checkUrl } = require("../dist/nexus/safeFetch.js");

const { parseRobots, isBlocked } = require("../dist/nexus/robots.js");
const { parseSitemap, hreflangFromLinkHeader } = require("../dist/nexus/sitemap.js");
const { checkHreflangCode } = require("../dist/nexus/hreflangCodes.js");

const load = (url, html, status = 200, o = {}) => {
  const scan = scanHtml(html, url);
  return {
    requested: o.requested || url,
    fetched: { url, status, contentType: "text/html", body: html, headers: o.headers || {}, redirects: o.redirects || [] },
    scan,
    contentLang: pageLanguage(scan),
  };
};

test("language of short UI texts", () => {
  assert.equal(detectLang("Ajouter au panier"), "fr");
  assert.equal(detectLang("Book now"), "en");
  assert.equal(detectLang("Learn more about our services"), "en");
  assert.equal(detectLang("NOXEL SEO"), "unknown");
});

test("English left on a French page, wrong lang and non reciprocal hreflang are reported", () => {
  const fr = `<html lang="en"><head><title>Plomberie Côté — Accueil</title>
    <link rel="alternate" hreflang="fr-CA" href="https://ex.ca/fr/"><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/"></head>
    <body><h1>Votre plombier de confiance à Sherbrooke</h1><p>Nous réparons les fuites et les chauffe-eau depuis 1998.</p>
    <button>Book now</button><a href="/terms">Terms of use</a></body></html>`;
  const en = `<html lang="en"><head><title>Côté Plumbing</title><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/"></head>
    <body><h1>Your trusted plumber in Sherbrooke</h1><p>We fix leaks and water heaters since 1998.</p></body></html>`;
  const report = analyse("https://ex.ca/fr/", [load("https://ex.ca/fr/", fr), load("https://ex.ca/en/", en)]);
  const codes = report.issues.map((i) => i.code);
  assert.ok(codes.includes("wrong_html_lang"));
  assert.ok(codes.includes("english_on_french_page"));
  assert.ok(codes.includes("hreflang_not_reciprocal"));
  const english = report.issues.find((i) => i.code === "english_on_french_page");
  assert.deepEqual(english.examples.map((e) => e.text).sort(), ["Book now", "Terms of use"]);
  assert.equal(english.level, "critical", "buttons and links in English are critical");
  assert.ok(english.why.fr && english.fix.fr, "each issue says why and how to fix");
  assert.ok(report.score < 100);
  assert.equal(report.version, 3);
});

test("an English-only site gets the no French page warning", () => {
  const en = `<html lang="en"><head><title>Home</title></head><body><h1>Welcome to our store</h1><p>We sell the best products in the city.</p></body></html>`;
  const report = analyse("https://ex.com/", [load("https://ex.com/", en)]);
  assert.ok(report.issues.some((i) => i.code === "no_french_page"));
});

test("private and local addresses are refused", () => {
  for (const ip of ["10.0.0.1", "127.0.0.1", "169.254.169.254", "192.168.1.1", "::1", "::ffff:10.0.0.1", "fd00::1"]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.throws(() => checkUrl("http://localhost/"));
  assert.throws(() => checkUrl("http://127.0.0.1/"));
  assert.throws(() => checkUrl("https://exemple.ca:8443/"));
  assert.throws(() => checkUrl("ftp://exemple.ca/"));
  assert.doesNotThrow(() => checkUrl("https://exemple.ca/fr/"));
});

test("NEXUS core copies in the backend match frontend/src/nexus-core (node scripts/sync-nexus-core.mjs)", async () => {
  const fs = await import("node:fs");
  const { expectedFiles } = await import("../scripts/sync-nexus-core.mjs");
  for (const [file, content] of Object.entries(expectedFiles())) {
    assert.equal(fs.readFileSync(file, "utf8"), content, file);
  }
});

test("NEXUS common service: resolve gives French in Quebec and follows the browser elsewhere", () => {
  const { resolveLanguage } = require("../dist/nexus/core/resolve.js");
  assert.equal(resolveLanguage({ countryLanguages: ["en", "fr"], subdivision: "CA-QC", userLanguages: ["en-US"] }), "fr");
  assert.equal(resolveLanguage({ countryLanguages: ["en", "fr"], userLanguages: ["fr-CA", "en"] }), "fr");
  assert.equal(resolveLanguage({ countryLanguages: ["en", "fr"], userLanguages: ["de"] }), "en");
  assert.equal(resolveLanguage({ countryLanguages: ["nl", "fr", "de"], userLanguages: ["de"], available: ["fr", "nl"] }), "nl");
  assert.equal(resolveLanguage({ userLanguages: ["es-MX"], available: ["fr", "en"] }), "fr");
});

test("v2 technical checks: canonical, noindex, robots.txt, invalid code, hreflang to a redirect", () => {
  const fr = `<html lang="fr-CA"><head><title>Accueil</title><link rel="canonical" href="https://ex.ca/en/">
    <link rel="alternate" hreflang="fr-QC" href="https://ex.ca/fr/"><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en">
    <meta name="robots" content="noindex"></head><body><h1>Votre plombier de confiance à Sherbrooke</h1><p>Nous réparons les fuites depuis 1998.</p></body></html>`;
  const en = `<html lang="en-CA"><head><title>Home</title><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/">
    <link rel="alternate" hreflang="fr-CA" href="https://ex.ca/fr/"></head><body><h1>Your trusted plumber in Sherbrooke</h1><p>We fix leaks since 1998.</p></body></html>`;
  const robots = parseRobots("User-agent: *\nDisallow: /fr/\nAllow: /fr/contact");
  const report = analyse(
    "https://ex.ca/fr/",
    [load("https://ex.ca/fr/", fr), load("https://ex.ca/en/", en, 200, { requested: "https://ex.ca/en", redirects: [{ url: "https://ex.ca/en", status: 301 }] })],
    { robots, sitemap: { found: true, urls: [] } }
  );
  const codes = report.issues.map((i) => i.code);
  for (const c of ["canonical_other_language", "noindex_in_set", "robots_blocked", "invalid_hreflang_code", "hreflang_to_redirect", "sitemap_no_alternates"]) {
    assert.ok(codes.includes(c), c);
  }
  assert.equal(codes.filter((c) => c === "hreflang_to_redirect").length, 1, "no duplicate");
  assert.equal(report.issues[0].level, "critical", "sorted by level");
  assert.match(report.issues.find((i) => i.code === "canonical_other_language").example, /rel="canonical" href="https:\/\/ex.ca\/fr\/"/);
});

test("robots.txt, sitemap, Link header and hreflang codes", () => {
  const robots = parseRobots("User-agent: Googlebot\nDisallow: /private\n\nUser-agent: *\nDisallow: /\nSitemap: https://ex.ca/sitemap.xml");
  assert.equal(isBlocked(robots, "https://ex.ca/private/x"), true, "Googlebot group wins");
  assert.equal(isBlocked(robots, "https://ex.ca/fr/"), false);
  assert.deepEqual(robots.sitemaps, ["https://ex.ca/sitemap.xml"]);
  const map = parseSitemap(`<urlset xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>https://ex.ca/fr/</loc>
    <xhtml:link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/"/></url></urlset>`);
  assert.deepEqual(map.urls[0].alternates, [{ lang: "en-ca", href: "https://ex.ca/en/" }]);
  assert.deepEqual(hreflangFromLinkHeader('<https://ex.ca/en/>; rel="alternate"; hreflang="en"', "https://ex.ca/fr/"), [
    { lang: "en", href: "https://ex.ca/en/" },
  ]);
  assert.equal(checkHreflangCode("fr-CA").valid, true);
  assert.equal(checkHreflangCode("es-419").valid, true);
  assert.equal(checkHreflangCode("x-default").valid, true);
  assert.deepEqual(checkHreflangCode("en-UK"), { valid: false, suggestion: "en-GB" });
  assert.equal(checkHreflangCode("french").valid, false);
});

const { localizationFindings, pageMarket, sectionsInOtherLanguage, switcherFindings } = require("../dist/nexus/localize.js");

test("v3: content not adapted to the market", () => {
  assert.equal(pageMarket("fr-ca", "https://ex.com/"), "CA");
  assert.equal(pageMarket("fr", "https://ex.fr/"), "FR");
  assert.equal(pageMarket(null, "https://ex.com/"), null);
  const blocks = [
    { kind: "paragraph", text: "Livraison gratuite dès $50 partout au Québec, prix en USD." },
    { kind: "paragraph", text: "Promo valide jusqu'au 03/04/2027. Colis de 5 lbs maximum." },
    { kind: "paragraph", text: "Abonnez-vous à notre newsletter et recevez un e-mail chaque week-end." },
    { kind: "paragraph", text: "Offre du 12/12/2026 : même jour, même mois." },
  ];
  const codes = localizationFindings(blocks, "fr", "CA", ["+33123456789", "+18195551234"]).map((f) => f.code);
  assert.deepEqual(codes.sort(), ["ambiguous_date", "english_price_format", "european_terms_quebec", "foreign_phone", "imperial_units", "usd_on_canadian_page"]);
  const euro = localizationFindings(blocks, "fr", "CA").find((f) => f.code === "european_terms_quebec");
  assert.equal(euro.ctx.words, "newsletter, e-mail, week-end");
  // En France, « e-mail » et « week-end » sont normaux, les livres ne passent pas
  const fr = localizationFindings(blocks, "fr", "FR").map((f) => f.code);
  assert.ok(!fr.includes("european_terms_quebec") && !fr.includes("usd_on_canadian_page"));
  assert.ok(fr.includes("imperial_units"));
  // Une page anglaise des États-Unis : rien à redire sur $50 ni sur les lbs
  const us = localizationFindings([{ kind: "paragraph", text: "Free shipping over $50, up to 5 lbs." }], "en", "US").map((f) => f.code);
  assert.deepEqual(us, []);
});

test("v3: sections in the other language, switcher, auto-redirect script and RTL", () => {
  const html = `<html lang="fr-CA"><head><title>Accueil</title><script>if (navigator.language.startsWith("en")) window.location = "/en/";</script>
    <link rel="alternate" hreflang="fr-CA" href="https://ex.ca/"><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/"></head>
    <body><nav><a href="/">Home</a> <a href="/about">About us</a> <a href="/contact">Contact us</a> <a href="/en/"><img src="/flags/gb.png" alt="flag"> EN</a></nav>
    <main><h1>Bienvenue chez nous</h1><p>Nous offrons des services de rénovation pour les maisons de la région depuis vingt ans.</p></main>
    <footer>Tous droits réservés. Politique de confidentialité et conditions d'utilisation.</footer></body></html>`;
  const scan = scanHtml(html, "https://ex.ca/");
  assert.equal(scan.autoLangScript, true);
  assert.deepEqual(sectionsInOtherLanguage(scan, "fr"), ["nav"]);
  assert.equal(scan.switcher.length, 1);
  assert.deepEqual(switcherFindings(scan).map((f) => f.code), ["switcher_flags", "switcher_codes_only", "switcher_no_lang_attr"]);
  const good = scanHtml(`<html lang="fr"><body><header><a href="/en/" hreflang="en" lang="en">English</a></header></body></html>`, "https://ex.ca/");
  assert.deepEqual(switcherFindings(good), []);
  const none = scanHtml(`<html lang="fr"><body><p>Rien</p></body></html>`, "https://ex.ca/");
  assert.deepEqual(switcherFindings(none).map((f) => f.code), ["switcher_missing"]);

  const en = `<html lang="en-CA"><head><title>Home</title><link rel="alternate" hreflang="fr-CA" href="https://ex.ca/"><link rel="alternate" hreflang="en-CA" href="https://ex.ca/en/"></head>
    <body><h1>Welcome to our company</h1><p>We offer renovation services for homes in the area for twenty years.</p></body></html>`;
  const ar = `<html lang="ar"><head><title>الرئيسية</title></head><body><p>مرحبا</p></body></html>`;
  const report = analyse("https://ex.ca/", [load("https://ex.ca/", html), load("https://ex.ca/en/", en), load("https://ex.ca/ar/", ar)], {
    robots: null,
    sitemap: null,
    langRedirect: { fr: "https://ex.ca/", en: "https://ex.ca/en/" },
  });
  const codes = report.issues.map((i) => i.code);
  for (const c of ["auto_language_script", "section_in_other_language", "switcher_flags", "accept_language_redirect", "rtl_missing_dir"]) assert.ok(codes.includes(c), c);
  assert.equal(report.issues.find((i) => i.code === "section_in_other_language").level, "critical"); // the menu
  assert.deepEqual(report.pages[0].sectionsInOtherLanguage, ["nav"]);
  assert.equal(codes.filter((c) => c === "auto_language_script").length, 1);
});
