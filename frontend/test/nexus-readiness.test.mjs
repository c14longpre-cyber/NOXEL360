// NOXEL NEXUS Readiness Score (v3) : notes par dimension, score global et plan d'action.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as r from "../src/pages/nexus/readiness.js";

test("legal compliance from NOXEL Conformité: share of criteria met, P1 failures first", () => {
  const d = r.legalFrom({
    summary: { pass: 6, fail: 2, partial: 2, unknown: 1, notApplicable: 3 },
    results: [
      { state: "fail", priority: "P1", title: "Politique de confidentialité", fix: "Ajoutez une politique." },
      { state: "partial", priority: "P2", title: "Bannière témoins", fix: null },
      { state: "pass", priority: "P1", title: "HTTPS", fix: null },
    ],
  });
  assert.equal(d.score, 70); // (6 + 1) / 10
  assert.deepEqual(d.actions.map((a) => [a.priority, a.text]), [[1, "Ajoutez une politique."], [2, "Bannière témoins"]]);
});

test("advertising: −25 per high risk, −10 per medium", () => {
  const d = r.adsFrom([{ level: "high", message: { fr: "Enfants", en: "Kids" } }, { level: "medium", message: { fr: "Superlatif", en: "Superlative" } }, { level: "low", message: { fr: "x", en: "x" } }], "fr");
  assert.equal(d.score, 65);
  assert.deepEqual(d.actions.map((a) => a.text), ["Enfants", "Superlatif"]);
  assert.equal(r.adsFrom(undefined, "fr").score, 100);
});

test("SEO/AI averages AEO and GEO; one missing still counts; none = error", () => {
  assert.equal(r.seoAiFrom({ score: 60, topRecommendations: ["A"] }, { score: 81, topRecommendations: ["A", "B"] }).score, 71);
  assert.equal(r.seoAiFrom({ score: 40 }, undefined).score, 40);
  assert.equal(r.seoAiFrom(undefined, undefined).status, "error");
  assert.equal(r.uxFrom({ score: 88, topRecommendations: ["Compressez les images"] }).actions[0].text, "Compressez les images");
});

test("overall score ignores errors and reputation; plan sorts by priority then dimension, no duplicates", () => {
  const dims = [
    r.legalFrom({ summary: { pass: 1, fail: 1, partial: 0 }, results: [{ state: "fail", priority: "P1", title: "T", fix: "Réparer A" }] }),
    r.adsFrom([], "fr"),
    r.trustDimFrom({ score: 70, checks: [{ status: "warn", label: { fr: "Garanties", en: "W" }, detail: { fr: "Ajoutez la durée.", en: "" } }] }, "fr"),
    r.seoAiFrom({ score: 50, topRecommendations: ["Réparer A", "FAQ"] }, undefined),
    { code: "ux", score: null, status: "error", actions: [] },
    r.REPUTATION_SOON,
  ];
  assert.equal(r.readinessScore(dims), Math.round((50 + 100 + 70 + 50) / 4));
  const plan = r.actionPlan(dims);
  assert.equal(plan[0].text, "Réparer A");
  assert.equal(plan[0].dim, "legal");
  assert.equal(plan.filter((a) => a.text === "Réparer A").length, 1);
  assert.equal(plan[1].dim, "trust");
  assert.equal(r.readinessScore([r.REPUTATION_SOON]), null);
});

test("domain for NOXEL SEO tools and markets", () => {
  assert.equal(r.domainOf("https://www.exemple.ca/page?x=1"), "exemple.ca");
  assert.equal(r.domainOf("exemple.ca"), "exemple.ca");
  assert.equal(r.domainOf("pas une adresse"), null);
  assert.deepEqual(r.READINESS_MARKETS.map((m) => m.legal), ["qc", "ca", "eu", "us"]);
  assert.equal(r.DIMENSIONS.length, 6);
});

test("reputation dimension from the NEXUS report", () => {
  const d = r.reputationDimFrom({ score: 60, checks: [{ status: "fail", label: { fr: "Profils sociaux liés", en: "" }, detail: { fr: "Aucun profil.", en: "" } }, { status: "ok", label: { fr: "x", en: "" }, detail: { fr: "", en: "" } }] }, "fr");
  assert.equal(d.score, 60);
  assert.equal(d.status, "done");
  assert.deepEqual(d.actions.map((a) => [a.priority, a.text]), [[2, "Profils sociaux liés : Aucun profil."]]);
  assert.equal(r.reputationDimFrom(null, "fr").status, "error");
});
