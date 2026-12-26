// NOXEL NEXUS — lien de partage du rapport (#r=…) : le jeton fait par
// reportShare.ts doit être relu par la page /nexus/rapport/, sans serveur.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { encodeReport, shareLink, SHARE_DAYS } from "../src/pages/nexus/reportShare.js";

const viewer = readFileSync(new URL("../public/nexus/rapport/index.html", import.meta.url), "utf8");

function viewerDecode() {
  const start = viewer.indexOf("function b64urlToBytes");
  const end = viewer.indexOf("var LEVELS");
  assert.ok(start > 0 && end > start, "viewer decode functions found");
  return new Function(`${viewer.slice(start, end)}; return decode;`)();
}

function bigReport() {
  const T = (s) => ({ fr: `${s} (fr)`, en: `${s} (en)` });
  return {
    version: 2,
    site: "https://exemple.ca/",
    checkedAt: new Date().toISOString(),
    score: 62,
    pages: Array.from({ length: 12 }, (_, i) => ({
      url: `https://exemple.ca/page-${i}`,
      requested: `https://exemple.ca/page-${i}`,
      status: 200,
      redirects: 0,
      htmlLang: "fr-CA",
      contentLang: "fr",
      hreflang: [{ lang: "en-CA", href: `https://exemple.ca/en/page-${i}`, source: "html" }],
      canonical: `https://exemple.ca/page-${i}`,
      noindex: false,
      robotsBlocked: false,
      englishOnFrench: 2,
    })),
    issues: Array.from({ length: 40 }, (_, i) => ({
      level: ["critical", "important", "improvement", "info"][i % 4],
      code: "english_on_french_page",
      page: `https://exemple.ca/page-${i % 12}`,
      problem: T("Texte anglais sur une page française"),
      why: T("Les visiteurs du Québec s'attendent au français partout"),
      fix: T("Traduire les boutons et les liens"),
      example: '<html lang="fr-CA">\n<link rel="alternate" hreflang="en-CA" href="https://exemple.ca/en/">',
      examples: [{ kind: "button", text: "Add to cart" }],
    })),
    summary: { frenchPages: 12, englishPages: 0, otherPages: 0, byLevel: { critical: 10, important: 10, improvement: 10, info: 10 } },
    hreflangSources: { html: true, header: false, sitemap: false },
    disclaimer: T("Analyse automatique"),
  };
}

test("share token round-trips through the /nexus/rapport/ viewer", async () => {
  const report = bigReport();
  const token = await encodeReport(report, { name: "Client test" });
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  const payload = await viewerDecode()(token);
  assert.equal(payload.v, 1);
  assert.deepEqual(payload.report, report);
  assert.equal(payload.client.name, "Client test");
  const days = (Date.parse(payload.exp) - Date.now()) / 86_400_000;
  assert.ok(days > SHARE_DAYS - 0.1 && days <= SHARE_DAYS);
});

test("share link stays short enough for browsers and chat apps", async () => {
  const link = await shareLink(bigReport(), "fr", {}, true);
  assert.ok(link.startsWith("https://noxel360.com/nexus/rapport/?lang=fr&print=1#r="));
  assert.ok(link.length < 16000, `link is ${link.length} characters`);
});

test("viewer page is noindex, sends no referrer and loads nothing from outside", () => {
  assert.match(viewer, /<meta name="robots" content="noindex/);
  assert.match(viewer, /<meta name="referrer" content="no-referrer"/);
  assert.doesNotMatch(viewer, /<script[^>]+src=/);
  assert.doesNotMatch(viewer, /innerHTML/);
});

test("versions map: which page has which language", async () => {
  const { versionsMap } = await import("../src/pages/nexus/versionsData.js");
  const m = versionsMap([
    { url: "https://ex.ca/", contentLang: "fr", htmlLang: "fr-CA", hreflang: [{ lang: "en-CA", href: "https://ex.ca/en/" }, { lang: "x-default", href: "https://ex.ca/" }] },
    { url: "https://ex.ca/services", contentLang: "fr", htmlLang: "fr-CA", hreflang: [] },
    { url: "https://ex.ca/nl/", contentLang: "other", htmlLang: "nl-BE", hreflang: [] },
  ]);
  assert.deepEqual(m.langs, ["en", "fr", "nl"]);
  assert.deepEqual(m.rows[0].has, { en: true, fr: true, nl: false });
  assert.deepEqual(m.rows[1].has, { en: false, fr: true, nl: false });
  assert.deepEqual(m.rows[2].has, { en: false, fr: false, nl: true });
});
