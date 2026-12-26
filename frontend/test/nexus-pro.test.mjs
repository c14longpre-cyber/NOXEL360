// NOXEL NEXUS pro (v3) — données des onglets « Contenu régionalisé » et « Projets clients ».
import { test } from "node:test";
import assert from "node:assert/strict";
import { REGIONAL_TARGETS, targetKey, targetLabel, delta, issueTitle, AI_CHECK_LABEL } from "../src/pages/nexus/proData.js";
import { MARKETS } from "../src/nexus-core/markets.js";

test("every regional target is a real market in one of its languages, no duplicates", () => {
  const keys = new Set();
  for (const t of REGIONAL_TARGETS) {
    const m = MARKETS.find((x) => x.code === t.market);
    assert.ok(m, t.market);
    assert.ok(m.languages.includes(t.lang), targetKey(t));
    assert.ok(!keys.has(targetKey(t)));
    keys.add(targetKey(t));
  }
  assert.equal(targetLabel({ market: "CA-QC", lang: "fr" }, "fr"), "Québec, français");
});

test("before/after helpers", () => {
  assert.equal(delta(5), "+5");
  assert.equal(delta(-3), "−3");
  assert.equal(delta(0), "0");
  assert.equal(delta(null), "");
  const s = { summary: { codes: {}, titles: { no_hreflang: { fr: "Aucune hreflang", en: "No hreflang" } }, aiFailed: [], pages: 1 } };
  assert.equal(issueTitle("no_hreflang", "fr", null, s), "Aucune hreflang");
  assert.equal(issueTitle("missing_x_default", "en", s), "missing x default");
  for (const code of ["ai_search_bots", "indexable_languages", "declared_languages", "both_languages", "structured_data", "llms_txt"]) assert.ok(AI_CHECK_LABEL[code]);
});

test("writing styles match the server's codes", async () => {
  const { WRITING_STYLES, MAX_STYLES, MAX_VERSIONS, styleLabel } = await import("../src/pages/nexus/proData.js");
  assert.deepEqual(WRITING_STYLES.map((s) => s.id), ["professional", "dynamic", "plain", "warm", "youthful", "premium"]);
  assert.equal(MAX_STYLES, 3);
  assert.equal(MAX_VERSIONS, 6);
  assert.equal(styleLabel("plain", "fr"), "Vulgarisé");
});
