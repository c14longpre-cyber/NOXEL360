// NOXEL NEXUS — script de suggestion de langue (public/nexus/v1/lang.js), avec un faux DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync("public/nexus/v1/lang.js", "utf8");

function run({
  pageLang = "en",
  alternates = { en: "https://ex.ca/en/", fr: "https://ex.ca/fr/" },
  languages = ["en-US"],
  tz = "America/Vancouver",
  options = {},
  path = "/",
  meta = null,
  htmlOff = false,
  mobile = false,
} = {}) {
  const appended = [];
  const el = () => {
    const node = { attrs: {}, children: [], textContent: "", href: "", type: "",
      setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; },
      appendChild(c) { this.children.push(c); }, addEventListener() {}, remove() {},
      attachShadow() { return node; } };
    return node;
  };
  const links = Object.entries(alternates).map(([hl, href]) => ({ href, getAttribute: (k) => (k === "hreflang" ? hl : null) }));
  const store = {};
  const timers = [];
  const ctx = {
    window: {},
    navigator: { languages, language: languages[0] },
    location: { origin: "https://ex.ca", pathname: path },
    matchMedia: (q) => ({ matches: mobile && /max-width/.test(q) }),
    setTimeout: (fn, ms) => {
      timers.push(ms);
      fn();
    },
    URL,
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: tz }) }), DisplayNames: Intl.DisplayNames },
    document: {
      readyState: "complete",
      currentScript: { getAttribute: (k) => (k.startsWith("data-") && k.slice(5) in options ? options[k.slice(5)] : null) },
      documentElement: { getAttribute: (k) => (k === "lang" ? pageLang : k === "data-nexus-lang" && htmlOff ? "off" : null) },
      querySelectorAll: () => links,
      querySelector: () => (meta ? { getAttribute: () => meta } : null),
      createElement: el,
      body: { appendChild: (n) => appended.push(n) },
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  if (!appended.length) return null;
  const box = appended[0].children[0];
  return { text: box.children[0].textContent, href: box.children[1].href, style: box.attrs.style, timers };
}

test("suggests French to a French browser on an English page", () => {
  const r = run({ languages: ["fr-CA", "en"] });
  assert.equal(r?.text, "Cette page existe en français.");
  assert.equal(r?.href, "https://ex.ca/fr/");
});

test("suggests French in Quebec when no browser language is offered", () => {
  assert.equal(run({ languages: ["de"], tz: "America/Montreal" })?.href, "https://ex.ca/fr/");
});

test("stays quiet when the visitor already reads a language they prefer", () => {
  assert.equal(run({ languages: ["en-CA", "fr"] }), null);
  assert.equal(run({ pageLang: "fr", languages: ["fr-CA"], tz: "America/Montreal" }), null);
});

test("stays quiet without hreflang, and never points to another site", () => {
  assert.equal(run({ alternates: {}, languages: ["fr"] }), null);
  assert.equal(run({ alternates: { en: "https://ex.ca/", fr: "https://evil.example/fr/" }, languages: ["fr"] }), null);
});

test("options: data-languages limits what is offered", () => {
  const alternates = { en: "https://ex.ca/en/", fr: "https://ex.ca/fr/", es: "https://ex.ca/es/" };
  assert.equal(run({ alternates, languages: ["es"] })?.href, "https://ex.ca/es/");
  assert.equal(run({ alternates, languages: ["es"], options: { languages: "fr,en" } }), null);
});

test("options: data-default-lang is offered when no browser language matches", () => {
  assert.equal(run({ languages: ["de"] }), null);
  assert.equal(run({ languages: ["de"], options: { "default-lang": "fr" } })?.href, "https://ex.ca/fr/");
  assert.equal(run({ pageLang: "fr", languages: ["de"], options: { "default-lang": "fr" } }), null);
});

test("options: data-detect=browser skips the Quebec guess, off uses only the default", () => {
  assert.equal(run({ languages: ["de"], tz: "America/Montreal", options: { detect: "browser" } }), null);
  assert.equal(run({ languages: ["fr-CA"], options: { detect: "off" } }), null);
  assert.equal(run({ languages: ["en-CA"], options: { detect: "off", "default-lang": "fr" } })?.href, "https://ex.ca/fr/");
});

test("options: exclude paths, page opt-out and mobile", () => {
  const fr = { languages: ["fr-CA"] };
  assert.equal(run({ ...fr, path: "/checkout/pay", options: { exclude: "/panier, /checkout/*" } }), null);
  assert.equal(run({ ...fr, path: "/panier/", options: { exclude: "/panier" } }), null);
  assert.ok(run({ ...fr, path: "/produits", options: { exclude: "/panier,/checkout/*" } }));
  assert.equal(run({ ...fr, meta: "off" }), null);
  assert.equal(run({ ...fr, htmlOff: true }), null);
  assert.equal(run({ ...fr, mobile: true, options: { mobile: "off" } }), null);
  assert.ok(run({ ...fr, mobile: true }));
});

test("options: delay and position", () => {
  const r = run({ languages: ["fr-CA"], options: { delay: "99999", position: "top-left" } });
  assert.deepEqual(r?.timers, [30000]);
  assert.match(r?.style ?? "", /left:16px;top:16px;/);
  assert.match(run({ languages: ["fr-CA"], options: { position: "nope" } })?.style ?? "", /right:16px;bottom:16px;/);
});

test("snippet builder writes only the options that differ from the default", async () => {
  const { buildLangSnippet } = await import("../src/pages/nexus/langSnippet.js");
  assert.equal(buildLangSnippet({}), '<script src="https://noxel360.com/nexus/v1/lang.js" defer></script>');
  const s = buildLangSnippet({
    position: "bottom-left",
    accent: "#ff0000",
    languages: "fr, en-CA; xx<script>",
    defaultLang: "fr",
    detect: "browser",
    delay: 1500,
    mobileOff: true,
    exclude: 'panier, /checkout/*, javascript:alert(1), "x"',
  });
  assert.equal(
    s,
    '<script src="https://noxel360.com/nexus/v1/lang.js" defer data-position="bottom-left" data-accent="#ff0000" data-languages="fr,en-CA" data-default-lang="fr" data-detect="browser" data-delay="1500" data-mobile="off" data-exclude="/panier,/checkout/*"></script>'
  );
  assert.doesNotMatch(buildLangSnippet({ accent: '"><img>' }), /img/);
});
