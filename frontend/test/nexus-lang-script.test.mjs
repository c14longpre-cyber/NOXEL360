// NOXEL NEXUS — script de suggestion de langue (public/nexus/v1/lang.js), avec un faux DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync("public/nexus/v1/lang.js", "utf8");

function run({ pageLang = "en", alternates = { en: "https://ex.ca/en/", fr: "https://ex.ca/fr/" }, languages = ["en-US"], tz = "America/Vancouver" } = {}) {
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
  const ctx = {
    window: {},
    navigator: { languages, language: languages[0] },
    location: { origin: "https://ex.ca" },
    URL,
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: tz }) }), DisplayNames: Intl.DisplayNames },
    document: {
      readyState: "complete",
      currentScript: { getAttribute: () => null },
      documentElement: { getAttribute: () => pageLang },
      querySelectorAll: () => links,
      createElement: el,
      body: { appendChild: (n) => appended.push(n) },
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  if (!appended.length) return null;
  const box = appended[0].children[0];
  return { text: box.children[0].textContent, href: box.children[1].href };
}

test("suggests French to a French browser on an English page", () => {
  assert.deepEqual(run({ languages: ["fr-CA", "en"] }), { text: "Cette page existe en français.", href: "https://ex.ca/fr/" });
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
