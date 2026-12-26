// NOXEL NEXUS v3 : matrice des marchés, NEXUS Ready, profil international, balises hreflang, simulateur.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  marketMatrix,
  readinessSentence,
  hreflangTags,
  internationalProfile,
  profileToMarkdown,
  siteOrigin,
  langSuggestion,
  simulateVisitor,
  homeFromReport,
} from "../src/pages/nexus/international.js";

const page = (url, contentLang, htmlLang, hreflang = []) => ({ url, contentLang, htmlLang, hreflang });
const H = (lang, href) => ({ lang, href });
const ALT = [H("fr-CA", "https://ex.ca/fr/"), H("en-CA", "https://ex.ca/en/"), H("x-default", "https://ex.ca/en/")];
const REPORT = {
  pages: [page("https://ex.ca/en/", "en", "en-CA", ALT), page("https://ex.ca/fr/", "fr", "fr-CA", ALT)],
  issues: [{ level: "important", page: "https://ex.ca/fr/" }, { level: "info" }],
};

test("matrix: bilingual Canadian site is ready for Canada, not for France or the US Spanish market", () => {
  const rows = marketMatrix(REPORT, "fr");
  const by = Object.fromEntries(rows.map((r) => [r.code, r]));
  assert.equal(by["CA-QC"].available, "yes");
  assert.equal(by["CA-QC"].ready, "ready"); // one important issue, no critical one
  assert.equal(by["CA-QC"].problems, 1);
  assert.equal(by["CA-NB"].ready, "ready");
  assert.equal(by.FR.available, "partial"); // French exists, but no fr-FR or fr tag
  assert.match(by.FR.missing.join(), /fr-FR/);
  assert.equal(by.US.available, "partial"); // English exists, no en-US or en tag
  assert.equal(by.CA_EN, undefined);
  const s = readinessSentence(rows, "fr");
  assert.match(s, /^Votre site est prêt pour Québec, Canada anglais/);
  assert.match(s, /partiellement prêt pour France/);
});

test("matrix: a French-only site without tags is not ready for English markets, and a critical issue blocks ready", () => {
  const r = { pages: [page("https://ex.fr/", "fr", "fr", [])], issues: [{ level: "critical", page: "https://ex.fr/" }] };
  const by = Object.fromEntries(marketMatrix(r, "en").map((x) => [x.code, x]));
  assert.equal(by.US.ready, "not_ready");
  assert.equal(by["CA-EN"].ready, "not_ready");
  assert.equal(by.FR.available, "yes"); // lang="fr" covers France
  assert.equal(by.FR.ready, "partial"); // but a critical problem is open
  assert.match(readinessSentence(Object.values(by), "en"), /not ready yet for .*United States/);
});

test("hreflang generator: HTML, sitemap and HTTP header, escaped", () => {
  const t = hreflangTags([{ hreflang: "fr-CA", url: "https://ex.com/fr/" }, { hreflang: "en-CA", url: "https://ex.com/en/?a=1&b=2" }], "https://ex.com/");
  assert.equal(t.html.split("\n").length, 3);
  assert.match(t.html, /hreflang="x-default" href="https:\/\/ex.com\/"/);
  assert.match(t.html, /a=1&amp;b=2/);
  assert.equal((t.sitemap.match(/<url>/g) || []).length, 2);
  assert.equal((t.sitemap.match(/xhtml:link/g) || []).length, 6);
  assert.match(t.header, /^Link: <https:\/\/ex.com\/fr\/>; rel="alternate"; hreflang="fr-CA", /);
});

test("profile: versions per market, shared fr-CA, folders or subdomains, Markdown export", () => {
  assert.equal(siteOrigin("Exemple.CA/page"), "https://exemple.ca");
  assert.equal(siteOrigin("pas une adresse"), null);
  const p = internationalProfile("exemple.ca", ["CA-QC", "CA-NB", "FR"], "folders", "fr");
  assert.deepEqual(p.versions.map((v) => v.locale), ["fr-CA", "en-CA", "fr-FR"]);
  assert.deepEqual(p.versions[0].markets, ["CA-QC", "CA-NB"]);
  assert.equal(p.versions[2].url, "https://exemple.ca/fr-fr/");
  assert.equal(p.xDefault, "https://exemple.ca/fr-ca/");
  assert.ok(p.pagesToCreate.some((x) => /Mentions légales/.test(x)));
  assert.ok(p.pagesToCreate.some((x) => /devise/.test(x))); // CAD and EUR
  const sub = internationalProfile("www.exemple.ca", ["US"], "subdomains", "en", false);
  assert.deepEqual(sub.versions.map((v) => v.url), ["https://en-us.exemple.ca/"]);
  const md = profileToMarkdown(p, "fr");
  assert.match(md, /^# Profil international — exemple\.ca/);
  assert.match(md, /hreflang="fr-FR" href="https:\/\/exemple\.ca\/fr-fr\/"/);
  assert.match(md, /pas un avis juridique/);
  assert.equal(internationalProfile("exemple.ca", [], "folders", "fr"), null);
});

// La même décision que le vrai lang.js, sur des cas tirés au hasard
function runLangJs({ pageLang, alternates, languages, tz, defaultLang }) {
  const code = fs.readFileSync("public/nexus/v1/lang.js", "utf8");
  const appended = [];
  const el = () => {
    const n = { attrs: {}, children: [], setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, appendChild(c) { this.children.push(c); }, addEventListener() {}, attachShadow() { return n; } };
    return n;
  };
  const links = Object.entries(alternates).map(([hl, href]) => ({ href, getAttribute: (k) => (k === "hreflang" ? hl : null) }));
  const ctx = {
    navigator: { languages, language: languages[0] },
    location: { origin: "https://ex.ca", pathname: "/" },
    URL,
    sessionStorage: { getItem: () => null, setItem() {} },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: tz }) }), DisplayNames: Intl.DisplayNames },
    document: {
      readyState: "complete",
      currentScript: { getAttribute: (k) => (k === "data-default-lang" ? defaultLang ?? null : null) },
      documentElement: { getAttribute: (k) => (k === "lang" ? pageLang : null) },
      querySelectorAll: () => links,
      querySelector: () => null,
      createElement: el,
      body: { appendChild: (x) => appended.push(x) },
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  return appended.length ? appended[0].children[0].attrs.lang : null;
}

test("simulator: langSuggestion makes the same choice as lang.js", () => {
  const ALTS = [{ en: "https://ex.ca/en/", fr: "https://ex.ca/fr/" }, { en: "https://ex.ca/en/", fr: "https://ex.ca/fr/", es: "https://ex.ca/es/" }, { fr: "https://ex.ca/fr/" }];
  const LANGS = [["fr-CA"], ["en-US"], ["de"], ["es", "en"], ["en-CA", "fr"]];
  const TZ = ["America/Montreal", "America/Toronto", "Europe/Paris"];
  for (const alternates of ALTS)
    for (const languages of LANGS)
      for (const tz of TZ)
        for (const pageLang of ["en", "fr"])
          for (const defaultLang of [undefined, "fr"]) {
            const mine = langSuggestion({ pageLang, alternates, browserLangs: languages, timeZone: tz, defaultLang });
            assert.equal(mine, runLangJs({ pageLang, alternates, languages, tz, defaultLang }), JSON.stringify({ alternates, languages, tz, pageLang, defaultLang }));
          }
});

test("simulator: a Quebec visitor on the English home page is offered French, with Quebec formats", () => {
  const home = homeFromReport(REPORT);
  assert.equal(home.pageLang, "en");
  const view = simulateVisitor({ market: "CA-QC", browserLang: "fr-CA", device: "desktop" }, home, "fr", new Date("2027-06-24T16:00:00Z"));
  assert.equal(view.suggestion.lang, "fr");
  assert.equal(view.suggestion.url, "https://ex.ca/fr/");
  assert.equal(view.locale, "fr-CA");
  assert.equal(view.currency, "CAD");
  assert.match(view.samplePrice, /29,99/);
  assert.match(view.sampleDate, /24 juin 2027/);
  assert.equal(view.dir, "ltr");
  assert.equal(view.warnings.length, 0);
});

test("simulator: Spanish visitor in the US gets a warning, mobile-off hides the banner, no report means formats only", () => {
  const home = homeFromReport(REPORT);
  const es = simulateVisitor({ market: "US", browserLang: "es-US", device: "desktop" }, home, "en");
  assert.equal(es.suggestion, null);
  assert.equal(es.hasOwnLanguage, false);
  assert.match(es.warnings[0], /No Spanish version/);
  const mob = simulateVisitor({ market: "CA-QC", browserLang: "fr", device: "mobile" }, home, "fr", new Date(), { mobileOff: true });
  assert.equal(mob.suggestion, null);
  assert.ok(mob.warnings.some((w) => /rien ne la lui propose/.test(w)));
  const none = simulateVisitor({ market: "FR", browserLang: "fr", device: "desktop" }, null, "fr");
  assert.equal(none.currency, "EUR");
  assert.match(none.warnings[0], /Lancez d'abord le diagnostic/);
  assert.equal(simulateVisitor({ market: "XX", browserLang: "fr", device: "desktop" }, null, "fr"), null);
  assert.equal(simulateVisitor({ market: "US", browserLang: "ar", device: "desktop" }, null, "en").dir, "rtl");
});
