// NOXEL NEXUS — vérificateur bilingue, sans réseau (lancé par `npm test`, après tsc).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { analyse, pageLanguage } = require("../dist/nexus/bilingualCheck.js");
const { scanHtml } = require("../dist/nexus/htmlScan.js");
const { detectLang } = require("../dist/nexus/langDetect.js");
const { isPublicAddress, checkUrl } = require("../dist/nexus/safeFetch.js");

const load = (url, html, status = 200) => {
  const scan = scanHtml(html, url);
  return { fetched: { url, status, contentType: "text/html", body: html }, scan, contentLang: pageLanguage(scan) };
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
  assert.ok(report.score < 100);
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
