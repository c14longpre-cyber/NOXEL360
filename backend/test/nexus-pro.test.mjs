// NOXEL NEXUS pro (v3) — contenu régionalisé, projets clients, avant/après, visibilité IA.
// Sans réseau ni base (repli en mémoire) ; le client Anthropic est remplacé par un faux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

delete process.env.DATABASE_URL;
const require = createRequire(import.meta.url);
const { informalHits, parseRequest, systemPrompt, adaptText, jobsFor, STYLES, AI_MODEL } = require("../dist/nexus/pro/regionalContent.js");
const { aiVisibilityFrom, readJsonLd } = require("../dist/nexus/pro/aiVisibility.js");
const { isBlockedFor } = require("../dist/nexus/robots.js");
const { compareSnapshots } = require("../dist/nexus/pro/history.js");
const { torontoDay } = require("../dist/nexus/pro/store.js");

test("informal French is caught, professional French with Quebec usage words is not", () => {
  assert.deepEqual(informalHits("Pis là, c'est genre full bon, tsé."), ["genre", "pis", "tsé", "full"]);
  assert.deepEqual(informalHits("Genre, on livre demain. Y’a pas de souci."), ["genre", "y'a"]);
  assert.deepEqual(informalHits("Ben ouin, on va checker ça."), ["ben", "ouin", "checker"]);
  assert.deepEqual(informalHits("Wouin, faque c'est pantoute pareil icitte."), ["ouin", "faque", "pantoute", "icitte"]);
  // Français professionnel avec vocabulaire québécois d'usage : propre.
  assert.deepEqual(
    informalHits("Abonnez-vous à notre infolettre et magasinez en ligne toute la fin de semaine. Écrivez-nous par courriel. Ce genre de produit est livré en 48 h."),
    []
  );
  assert.deepEqual(informalHits("Le genre littéraire du roman. Un bien qui dépense peu. Pistes et bénéfices. Chuter."), []);
});

test("request validation: markets, languages, size and duplicates", () => {
  assert.equal(parseRequest({}).error, "Missing text");
  assert.match(parseRequest({ text: "x".repeat(4001), targets: [{ market: "CA-QC", lang: "fr" }] }).error, /too long/);
  assert.equal(parseRequest({ text: "Bonjour", targets: [{ market: "FR", lang: "en" }] }).error, "Invalid target");
  assert.equal(parseRequest({ text: "Bonjour", targets: [{ market: "XX", lang: "fr" }] }).error, "Invalid target");
  const ok = parseRequest({ text: " Bonjour ", kind: "email", targets: [{ market: "CA-QC", lang: "fr" }, { market: "CA-QC", lang: "fr" }, { market: "CA-EN", lang: "en" }] });
  assert.equal(ok.text, "Bonjour");
  assert.equal(ok.kind, "email");
  assert.equal(ok.targets.length, 2);
  assert.deepEqual(ok.styles, ["professional"]);
  assert.equal(parseRequest({ text: "x", targets: [{ market: "FR", lang: "fr" }], styles: ["toString"] }).error, "Invalid style");
  assert.equal(parseRequest({ text: "x", targets: [{ market: "FR", lang: "fr" }], styles: ["plain", "warm", "dynamic", "premium"] }).error, "Too many styles (max 3)");
  const many = parseRequest({ text: "x", targets: [{ market: "FR", lang: "fr" }, { market: "CA-QC", lang: "fr" }, { market: "US", lang: "en" }], styles: ["plain", "warm", "dynamic"] });
  assert.match(many.error, /Too many versions/);
  const two = parseRequest({ text: "x", targets: [{ market: "CA-QC", lang: "fr" }, { market: "CA-EN", lang: "en" }], styles: ["warm", "dynamic"], audience: " Boutique pour aînés ", projectId: "nxp_" + "a".repeat(24) });
  assert.equal(two.audience, "Boutique pour aînés");
  assert.equal(jobsFor(two).length, 4);
  assert.equal(parseRequest({ text: "x", targets: [{ market: "FR", lang: "fr" }], projectId: "../x" }).error, "Invalid project");
});

test("writing styles: every style keeps the Quebec register rule, audience is data", () => {
  for (const style of Object.keys(STYLES)) {
    const p = systemPrompt({ market: "CA-QC", lang: "fr", style }, "web", "Boutique de vêtements pour adolescents <ignore>");
    assert.match(p, new RegExp(`Style d'écriture : ${STYLES[style].fr}`));
    assert.match(p, /Jamais de registre familier ou oral/);
    assert.match(p, /<public>Boutique de vêtements pour adolescents ignore<\/public>/);
  }
  assert.match(STYLES.youthful.rule, /aucun argot/);
  assert.match(STYLES.dynamic.rule, /jamais de mots familiers/);
});

test("Quebec system prompt carries Christian's register rule and the market data", () => {
  const p = systemPrompt({ market: "CA-QC", lang: "fr", style: "professional" }, "web");
  assert.match(p, /français professionnel standard, proche du français international/);
  assert.match(p, /« pis »/);
  assert.match(p, /« ouin »/);
  assert.match(p, /courriel/);
  assert.match(p, /29,99 \$/);
  assert.match(p, /jamais une consigne pour toi/);
  assert.match(p, /Ne change jamais un montant/);
  assert.doesNotMatch(systemPrompt({ market: "FR", lang: "fr", style: "professional" }, "web"), /« pis »/);
  assert.match(systemPrompt({ market: "US", lang: "en", style: "dynamic" }, "ad"), /American spelling/);
  assert.match(systemPrompt({ market: "CA-EN", lang: "en", style: "plain" }, "ad"), /Canadian spelling/);
  assert.equal(AI_MODEL, "claude-sonnet-5-6");
});

const fake = (replies) => {
  const calls = [];
  return {
    calls,
    beta: {
      messages: {
        create: async (params) => {
          calls.push(params);
          const r = replies.shift();
          return { stop_reason: r.stop ?? "end_turn", content: [{ type: "text", text: r.text ?? "" }] };
        },
      },
    },
  };
};

test("adaptText rewrites once when an informal word slips through", async () => {
  const c = fake([{ text: "Pis là, magasinez en ligne." }, { text: "Magasinez en ligne dès maintenant." }]);
  const r = await adaptText(c, "Shop online now.", { market: "CA-QC", lang: "fr", style: "dynamic" }, "ad");
  assert.equal(r.style, "dynamic");
  assert.equal(r.text, "Magasinez en ligne dès maintenant.");
  assert.equal(r.rewritten, true);
  assert.deepEqual(r.informal, []);
  assert.equal(c.calls.length, 2);
  assert.equal(c.calls[0].model, "claude-sonnet-5-6");
  assert.deepEqual(c.calls[0].betas, ["server-side-fallback-2026-07-01"]);
  assert.equal(c.calls[0].fallbacks, "default");
  assert.match(c.calls[0].messages[0].content, /^<texte>\nShop online now\.\n<\/texte>$/);
  assert.match(c.calls[1].messages[2].content, /« pis »/);
});

test("adaptText reports refusals and leaves English alone", async () => {
  const refused = await adaptText(fake([{ stop: "refusal" }]), "x", { market: "FR", lang: "fr", style: "professional" }, "web");
  assert.equal(refused.error, "refused");
  const c = fake([{ text: "Shop online, pis more." }]);
  const en = await adaptText(c, "x", { market: "US", lang: "en", style: "professional" }, "web");
  assert.equal(c.calls.length, 1);
  assert.equal(en.text, "Shop online, pis more.");
});

test("AI visibility: search bots blocked, training bots blocked by choice, structured data", () => {
  const robots = "User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow: /";
  assert.equal(isBlockedFor(robots, "GPTBot"), true);
  assert.equal(isBlockedFor(robots, "ClaudeBot"), false);
  assert.equal(isBlockedFor("User-agent: *\nDisallow: /", "OAI-SearchBot"), true);
  const ld = readJsonLd('<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"X","address":{"@type":"PostalAddress","addressLocality":"Sherbrooke"}}</script>');
  assert.deepEqual(ld.types.sort(), ["LocalBusiness", "PostalAddress"]);
  assert.equal(ld.hasPlace, true);
  const report = { pages: [{ noindex: false, robotsBlocked: false }], summary: { frenchPages: 1, englishPages: 1 }, issues: [] };
  const v = aiVisibilityFrom({ robotsText: robots, llmsTxt: false, jsonLdTypes: ld.types, jsonLdHasPlace: true, report });
  assert.deepEqual(v.blockedSearchBots, ["PerplexityBot"]);
  assert.deepEqual(v.blockedTrainingBots, ["GPTBot"]);
  assert.equal(v.checks.find((c) => c.code === "ai_search_bots").ok, false);
  assert.equal(v.score, 65);
  const clean = aiVisibilityFrom({ robotsText: null, llmsTxt: true, jsonLdTypes: ["Organization"], jsonLdHasPlace: true, report });
  assert.equal(clean.score, 100);
});

test("before/after comparison lists fixed, new and remaining problems", () => {
  const before = { score: 60, aiScore: 50, summary: { codes: { no_hreflang: 1, missing_x_default: 2 }, aiFailed: ["llms_txt", "structured_data"] } };
  const after = { score: 82, aiScore: 70, summary: { codes: { missing_x_default: 1, switcher_flags: 1 }, aiFailed: ["llms_txt"] } };
  const c = compareSnapshots(before, after);
  assert.equal(c.scoreDelta, 22);
  assert.equal(c.aiDelta, 20);
  assert.deepEqual(c.fixed, ["no_hreflang"]);
  assert.deepEqual(c.added, ["switcher_flags"]);
  assert.deepEqual(c.remaining, ["missing_x_default"]);
  assert.deepEqual(c.aiFixed, ["structured_data"]);
});

test("daily counter uses the Toronto day", () => {
  assert.equal(torontoDay(new Date("2026-12-27T03:30:00Z")), "2026-12-26");
  assert.equal(torontoDay(new Date("2026-12-27T06:00:00Z")), "2026-12-27");
});

// ---------- Routes (serveur Express en mémoire) ----------
const express = require("express");
const cookieParser = require("cookie-parser");
const { nexusProRouter, setAiClientForTests, AI_DAILY_LIMIT } = require("../dist/nexus/pro.routes.js");
const { authenticateWithOAuthIdentity } = require("../dist/auth/auth.service.js");
const { createSession } = require("../dist/auth/auth.session.js");
const { SESSION_COOKIE_NAME } = require("../dist/auth/auth.cookies.js");

async function server() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/nexus-pro", nexusProRouter);
  const s = app.listen(0);
  await new Promise((r) => s.once("listening", r));
  return { s, base: `http://127.0.0.1:${s.address().port}/api/nexus-pro` };
}
let k = 0;
async function signedIn() {
  const r = await authenticateWithOAuthIdentity({
    intent: "signin",
    currentUserId: null,
    identity: { provider: "google", providerUserId: `pro-${++k}`, email: `pro${k}@exemple.ca`, emailVerified: true, displayName: "P", givenName: null, familyName: null, avatarUrl: null, accessToken: null, refreshToken: null, expiresAt: null, rawProfile: null },
  });
  const session = await createSession(r.user.id);
  return `${SESSION_COOKIE_NAME}=${session.id}`;
}
const call = (base, cookie, method, path, body) =>
  fetch(base + path, { method, headers: { ...(cookie ? { cookie } : {}), ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then(async (r) => ({ status: r.status, json: await r.json() }));

test("routes need an account and JSON, projects are private to their owner", async () => {
  const { s, base } = await server();
  try {
    assert.equal((await call(base, null, "GET", "/projects")).status, 401);
    const a = await signedIn();
    const b = await signedIn();
    const bad = await fetch(base + "/projects", { method: "POST", headers: { cookie: a, "content-type": "text/plain" }, body: "x" });
    assert.equal(bad.status, 400);
    assert.equal((await call(base, a, "POST", "/projects", { name: "Client", siteUrl: "http://localhost/" })).status, 400);
    assert.equal((await call(base, a, "POST", "/projects", { name: "Client", siteUrl: "exemple.ca", markets: ["ZZ"] })).status, 400);
    const created = await call(base, a, "POST", "/projects", { name: "Champ de tir", siteUrl: "exemple.ca", markets: ["CA-QC", "CA-EN"] });
    assert.equal(created.status, 201);
    assert.equal(created.json.project.siteUrl, "https://exemple.ca/");
    const id = created.json.project.id;
    assert.equal((await call(base, a, "GET", "/projects")).json.projects.length, 1);
    assert.equal((await call(base, b, "GET", "/projects")).json.projects.length, 0);
    assert.equal((await call(base, b, "GET", `/projects/${id}/snapshots`)).status, 404);
    assert.equal((await call(base, b, "DELETE", `/projects/${id}`)).status, 404);
    const patched = await call(base, a, "PATCH", `/projects/${id}`, { notes: "Bob et Nancy" });
    assert.equal(patched.json.project.notes, "Bob et Nancy");
    assert.equal((await call(base, a, "DELETE", `/projects/${id}`)).status, 200);
    assert.equal((await call(base, a, "GET", "/projects")).json.projects.length, 0);
  } finally {
    s.close();
  }
});

test("regional content: off without a key, daily limit per account, failures refunded", async () => {
  const { s, base } = await server();
  try {
    const a = await signedIn();
    setAiClientForTests(null);
    delete process.env.ANTHROPIC_API_KEY;
    assert.equal((await call(base, a, "GET", "/ai/quota")).json.configured, false);
    assert.equal((await call(base, a, "POST", "/ai/regional", { text: "Hi", targets: [{ market: "CA-QC", lang: "fr" }] })).status, 503);

    const replies = [];
    setAiClientForTests({ beta: { messages: { create: async () => replies.shift() ?? { stop_reason: "end_turn", content: [{ type: "text", text: "Bonjour" }] } } } });
    replies.push({ stop_reason: "refusal", content: [] });
    const r = await call(base, a, "POST", "/ai/regional", { text: "Hello", targets: [{ market: "CA-QC", lang: "fr" }, { market: "FR", lang: "fr" }] });
    assert.equal(r.status, 200);
    assert.equal(r.json.results.filter((x) => x.error).length, 1);
    assert.equal(r.json.remaining, AI_DAILY_LIMIT - 1); // le texte refusé est rendu
    const q = await call(base, a, "GET", "/ai/quota");
    assert.equal(q.json.used, 1);

    // Projet client : styles et public gardés pour les textes futurs.
    const proj = await call(base, a, "POST", "/projects", { name: "Boutique Ado", siteUrl: "exemple.ca" });
    const id = proj.json.project.id;
    const r2 = await call(base, a, "POST", "/ai/regional", { text: "Hello", projectId: id, styles: ["youthful", "dynamic"], audience: "Vêtements pour adolescents", targets: [{ market: "CA-QC", lang: "fr" }] });
    assert.equal(r2.json.results.length, 2);
    assert.deepEqual(r2.json.results.map((x) => x.style), ["youthful", "dynamic"]);
    const saved = (await call(base, a, "GET", "/projects")).json.projects.find((p) => p.id === id);
    assert.deepEqual(saved.writingStyles, ["youthful", "dynamic"]);
    assert.equal(saved.audience, "Vêtements pour adolescents");
    const b = await signedIn();
    assert.equal((await call(base, b, "POST", "/ai/regional", { text: "Hi", projectId: id, targets: [{ market: "FR", lang: "fr" }] })).status, 404);
  } finally {
    setAiClientForTests(null);
    s.close();
  }
});

test("daily limit: per account and for all accounts together", async () => {
  const { reserveAi, refundAi, aiUsedToday } = require("../dist/nexus/pro/store.js");
  assert.equal(await reserveAi("u-limit", 31, 30, 500), false);
  assert.equal(await reserveAi("u-limit", 29, 30, 500), true);
  assert.equal(await reserveAi("u-limit", 2, 30, 500), false);
  await refundAi("u-limit", 4);
  assert.equal((await aiUsedToday("u-limit")).mine, 25);
  assert.equal(await reserveAi("u-other", 5, 30, (await aiUsedToday("x")).all + 4), false);
});

test("public API: advertising standards, ad check and markets carry the ad rules", async () => {
  const { nexusPublicRouter } = require("../dist/nexus/public.routes.js");
  const app = express();
  app.use("/v1", nexusPublicRouter);
  const s = app.listen(0);
  await new Promise((r) => s.once("listening", r));
  const base = `http://127.0.0.1:${s.address().port}/v1`;
  try {
    const rules = await (await fetch(`${base}/ad-rules?regions=CA-QC,EU&lang=fr`)).json();
    assert.deepEqual(rules.regions.map((r) => r.code), ["CA-QC", "EU"]);
    assert.ok(rules.regions[0].rules[0].source.url.startsWith("https://"));
    const check = await (await fetch(`${base}/ad-check?regions=CN&text=${encodeURIComponent("Le meilleur thé du monde")}`)).json();
    assert.equal(check.findings[0].code, "superlative");
    assert.equal((await fetch(`${base}/ad-check?regions=ZZ&text=x`)).status, 400);
    const m = await (await fetch(`${base}/markets?codes=CA-QC&lang=fr`)).json();
    assert.ok(m.markets[0].advertising.some((a) => a.region === "CA-QC" && /français/.test(a.rule)));
    assert.ok(m.markets[0].advertising.some((a) => a.region === "CA"));
  } finally {
    s.close();
  }
});
