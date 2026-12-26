// NOXEL NEXUS — normes publicitaires par région et vérificateur d'annonce (v3).
import { test } from "node:test";
import assert from "node:assert/strict";
import { AD_REGIONS, MARKET_AD_REGIONS, adRegion } from "../src/nexus-core/adRules.js";
import { checkAd, frenchShare } from "../src/nexus-core/adCheck.js";
import { MARKETS } from "../src/nexus-core/markets.js";

test("every rule has an https source, a date, a confidence and a risk", () => {
  const ids = new Set();
  for (const r of AD_REGIONS) {
    assert.ok(r.rules.length, r.code);
    for (const x of r.rules) {
      assert.ok(!ids.has(x.id), x.id);
      ids.add(x.id);
      assert.match(x.source.url, /^https:\/\//);
      assert.match(x.checked, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(["official", "secondary"].includes(x.confidence));
      assert.ok(["high", "medium", "low"].includes(x.risk));
      assert.ok(x.rule.fr && x.rule.en && x.topic.fr && x.topic.en);
    }
  }
  for (const m of MARKETS) for (const r of MARKET_AD_REGIONS[m.code] ?? []) assert.ok(adRegion(r), `${m.code} → ${r}`);
});

test("corrections of the pasted summary are recorded", () => {
  assert.match(adRegion("CA-QC").rules.find((r) => r.id === "qc_french").correction.fr, /affichage commercial/);
  assert.match(adRegion("CA").rules.find((r) => r.id === "ca_green").correction.fr, /26 mars 2026/);
  assert.match(adRegion("EU").rules.find((r) => r.id === "eu_green").rule.fr, /27 septembre 2026/);
  assert.match(adRegion("CN").rules.find((r) => r.id === "cn_review").correction.fr, /finance/);
});

test("ad checker: children in Quebec, green claims in the EU, superlatives in China", () => {
  const f = checkAd("The best eco-friendly toys for kids! Carbon neutral shipping.", ["CA-QC", "EU", "CN", "US"], { paid: true });
  const has = (region, code, level) => f.some((x) => x.region === region && x.code === code && (!level || x.level === level));
  assert.ok(has("CA-QC", "children", "high"));
  assert.ok(has("EU", "green_claim", "high"));
  assert.ok(has("CN", "superlative", "high"));
  assert.ok(has("US", "paid_disclosure", "high"));
  assert.equal(f[0].level, "high"); // trié par gravité
  assert.ok(f.find((x) => x.region === "EU" && x.code === "green_claim").rule.source.url.startsWith("https://"));
});

test("ad checker: France needs the exact mentions, alcohol needs the Évin warning", () => {
  const without = checkAd("Notre nouvelle bière de microbrasserie est arrivée, venez la goûter avec nous.", ["FR"], { paid: true, retouched: true });
  assert.ok(without.some((x) => x.code === "paid_disclosure"));
  assert.ok(without.some((x) => x.code === "retouched_image"));
  assert.ok(without.some((x) => x.code === "alcohol"));
  const withTags = checkAd("Collaboration commerciale. Image retouchée. Une robe pour l'été, avec vous dans la ville.", ["FR"], { paid: true, retouched: true });
  assert.equal(withTags.filter((x) => x.code === "paid_disclosure" || x.code === "retouched_image").length, 0);
});

test("ad checker: language and clean text", () => {
  assert.ok(frenchShare("Get the deal now and enjoy your new shoes with our team") < 0.35);
  assert.ok(checkAd("Get the deal now and enjoy your new shoes with our team today", ["CA-QC"]).some((x) => x.code === "language_missing_french"));
  assert.deepEqual(checkAd("Nos menuisiers fabriquent vos armoires sur mesure à Sherbrooke. Prenez rendez-vous.", ["CA-QC", "CA", "US"]), []);
  // « Paris » n'est pas un pari, « traitement des commandes » n'est pas une allégation de santé.
  assert.deepEqual(checkAd("Livraison à Paris en 48 h, traitement des commandes le jour même.", ["AE", "FR"]), []);
});
