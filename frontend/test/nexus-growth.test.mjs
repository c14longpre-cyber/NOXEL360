// NOXEL NEXUS — préparation à la croissance (v3) : radar, secteur, preuves, dossier ; conseils de NOXEL SEO.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as g from "../src/pages/nexus/growth.js";
import { toolTips } from "../src/pages/nexus/readiness.js";

const ALL = Object.fromEntries(Object.keys(g.ELEMENTS).map((k) => [k, true]));
const NONE = Object.fromEntries(Object.keys(g.ELEMENTS).map((k) => [k, false]));

test("radar: professional site missing four elements", () => {
  const el = { ...ALL, for_who: false, proof: false, indicative_price: false, cta_after_benefits: false };
  const r = g.radarFrom(el, 82);
  assert.deepEqual(r.missing, ["for_who", "proof", "indicative_price", "cta_after_benefits"]);
  assert.equal(r.message.fr, "Votre site semble professionnel, mais il manque 4 éléments qui freinent probablement la conversion.");
  assert.equal(g.radarFrom(ALL, 90).missing.length, 0);
  assert.ok(g.radarFrom(NONE, 40, true).missing.includes("returns")); // boutique : retours et délais en plus
  assert.equal(g.radarFrom({ ...ALL, faq: false }, 40).message.fr, "Il manque 1 élément qui aide le visiteur à passer à l'action.");
});

test("sector comparator: weighted maturity, no competitor named", () => {
  const roofer = { ...NONE, certification: true, portfolio: true, testimonials: true };
  const r = g.sectorFrom(roofer, "contractor");
  assert.equal(r.maturity, Math.round((6 / 11) * 100));
  assert.ok(r.missing.includes("guarantee"));
  assert.match(r.message.fr, /conforme sur les points vérifiés, mais son niveau de confiance est inférieur/);
  assert.match(g.sectorFrom(ALL, "restaurant").message.fr, /répond aux attentes normales du secteur restaurant/);
  assert.equal(g.sectorFrom(ALL, "nope"), null);
  for (const s of g.SECTORS) for (const e of s.expected) assert.ok(g.ELEMENTS[e], `${s.code}: ${e}`);
});

test("proof planner: missing proofs, sector order first", () => {
  const plan = g.proofPlan({ ...ALL, certification: false, testimonials: false, proof: false }, "contractor");
  assert.equal(plan[0].code, "certification"); // la licence passe d'abord pour un entrepreneur
  assert.ok(plan.some((p) => p.code === "review"));
  assert.ok(plan.length <= 4);
  assert.deepEqual(g.proofPlan(ALL), []);
});

test("trust file: escapes text, keeps only http links", () => {
  const html = g.dossierHtml({
    site: "https://exemple.ca/<x>",
    date: "2026-12-26",
    lang: "fr",
    score: 71,
    dimensions: [{ label: "Confiance", score: 80 }],
    found: { privacy: "https://exemple.ca/confidentialite", terms: "javascript:alert(1)" },
    elements: { ...NONE, faq: true },
    actions: ["Ajouter <b>une</b> garantie"],
  });
  assert.match(html, /Dossier de confiance/);
  assert.match(html, /https:\/\/exemple\.ca\/&lt;x&gt;/);
  assert.match(html, /href="https:\/\/exemple\.ca\/confidentialite"/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /Ajouter &lt;b&gt;une&lt;\/b&gt; garantie/);
  assert.match(html, /pas un avis juridique/);
});

test("NOXEL SEO tips: one per failing check, weakest first, near-duplicates removed", () => {
  const aeo = {
    checks: {
      schema: { pass: false, score: 0, maxScore: 20, tips: ["Ajoutez des données structurées JSON-LD à vos pages"] },
      faq: { pass: false, score: 0, maxScore: 15, tips: ["Ajoutez un schéma JSON-LD FAQPage : le premier signal AEO"] },
      depth: { pass: true, score: 4, maxScore: 10, tips: ["x"] },
      freshness: { pass: false, score: 3, maxScore: 10, tips: ["Ajoutez dateModified et datePublished au schéma de toutes les pages"] },
    },
    topRecommendations: ["Ajoutez un schéma FAQPage : les moteurs IA citent volontiers les questions-réponses"],
  };
  const sxo = { checks: { speed: { pass: false, score: 8, maxScore: 18, tips: ["Ajoutez loading=\"lazy\" aux images"] }, navigation: { pass: false, score: 0, maxScore: 11, tips: ["Ajoutez un élément <nav> avec une navigation claire"] } } };
  const tips = toolTips([aeo], 6);
  assert.equal(tips.filter((t) => /FAQPage/.test(t)).length, 1);
  assert.equal(tips[0], "Ajoutez des données structurées JSON-LD à vos pages");
  assert.deepEqual(toolTips([sxo], 5), ["Ajoutez un élément <nav> avec une navigation claire", "Ajoutez loading=\"lazy\" aux images"]);
});
