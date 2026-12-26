// NOXEL NEXUS v3 : sources et confiance des fêtes, jours observés, calendrier marketing par marché.
import test from "node:test";
import assert from "node:assert/strict";
import { holidaysFor, HOLIDAY_SOURCES, HOLIDAY_REGIONS, CONFIDENCE_OF } from "../src/nexus-core/holidays.js";
import { marketingCalendar, marketDifferences, calendarCsv } from "../src/pages/nexus/marketingCalendar.js";

test("every holiday region has an official https source and a verification date", () => {
  for (const r of HOLIDAY_REGIONS) {
    const s = HOLIDAY_SOURCES[r.code];
    assert.ok(s, r.code);
    assert.match(s.url, /^https:\/\/[^/]*(gouv|gov|canada\.ca|ontario\.ca|alberta\.ca|gnb\.ca|belgique\.be|opm\.gov)/);
    assert.match(s.verified, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(CONFIDENCE_OF.statutory, "official");
  assert.equal(CONFIDENCE_OF.commercial, "commercial");
});

test("Quebec moves Canada Day to July 2 when July 1 is a Sunday (CNESST)", () => {
  const d2029 = holidaysFor("CA-QC", 2029).filter((h) => h.kind === "statutory" && /Canada/.test(h.name.en));
  assert.deepEqual(d2029.map((h) => h.date), ["2029-07-02"]);
  const d2027 = holidaysFor("CA-QC", 2027).filter((h) => h.kind === "statutory" && /Canada/.test(h.name.en));
  assert.deepEqual(d2027.map((h) => h.date), ["2027-07-01"]);
});

test("US observed days: Saturday holiday on Friday, Sunday holiday on Monday", () => {
  const us = holidaysFor("US", 2027);
  // 2027-07-04 is a Sunday, 2027-12-25 a Saturday
  assert.ok(us.some((h) => h.date === "2027-07-05" && h.kind === "observance" && /observed/.test(h.name.en)));
  assert.ok(us.some((h) => h.date === "2027-12-24" && h.kind === "observance"));
  // 2027-06-19 (Juneteenth) is a Saturday too
  assert.ok(us.some((h) => h.date === "2027-06-18" && /Juneteenth/.test(h.name.en)));
});

test("marketing calendar: roles, publishing days and ideas", () => {
  const cal = marketingCalendar("CA-QC", "2027-01-01", "2027-02-28");
  const ny = cal.find((i) => i.date === "2027-01-01");
  assert.equal(ny.role, "avoid");
  assert.deepEqual(ny.publishOn, ["2026-12-29", "2027-01-01"]); // hours notice + greeting
  const val = cal.find((i) => /Valentin/.test(i.name.fr));
  assert.equal(val.role, "campaign");
  assert.deepEqual(val.publishOn, ["2027-01-31", "2027-02-07", "2027-02-13"]);
  assert.match(val.idea.fr, /2 semaines/);
});

test("market differences: Boxing Day and the Fête nationale", () => {
  const d = marketDifferences(["CA-QC", "CA-ON", "US"], "2027-06-01", "2027-12-31");
  const boxing = d.find((x) => /Boxing/.test(x.name.en));
  assert.equal(boxing.byRegion["CA-QC"], "observance");
  assert.equal(boxing.byRegion["CA-ON"], "statutory");
  assert.equal(boxing.byRegion.US, null);
  const fn = d.find((x) => x.date === "2027-06-24");
  assert.equal(fn.byRegion["CA-QC"], "statutory");
  assert.equal(fn.byRegion["CA-ON"], null);
  // Labour Day is the same everywhere in North America: not a difference
  assert.ok(!d.some((x) => x.date === "2027-09-06"));
});

test("calendar CSV: French uses semicolons and quotes text with separators", () => {
  const csv = calendarCsv(marketingCalendar("CA-QC", "2027-02-14", "2027-02-14"), "fr").split("\n");
  assert.equal(csv[0], "date;région;type;nom;rôle;publier le;idée");
  assert.match(csv[1], /^2027-02-14;CA-QC;commercial;Saint-Valentin;Campagne;2027-01-31 2027-02-07 2027-02-13;/);
});

test("compliance mode: every market has sourced items, technical vs human, and the export carries them", async () => {
  const { MARKETS, MARKET_COMPLIANCE, exportMarketProfile } = await import("../src/nexus-core/markets.js");
  for (const m of MARKETS) {
    const items = MARKET_COMPLIANCE[m.code];
    assert.ok(items && items.length, m.code);
    for (const c of items) {
      assert.match(c.source.url, /^https:\/\//);
      assert.ok(c.technical.fr && c.human.fr && c.topic.en);
      assert.ok(["high", "medium", "low"].includes(c.risk));
    }
  }
  const out = exportMarketProfile(["CA-QC"], "fr");
  assert.equal(out.markets[0].compliance[0].topic, "Charte de la langue française (Loi 96)");
  assert.equal(typeof out.markets[0].legal[0], "string"); // NOXEL MARKETING reads legal as text
});

test("API and status page: noindex, no external script, documents every public route", async () => {
  const { readFileSync } = await import("node:fs");
  const page = readFileSync(new URL("../public/nexus/api/index.html", import.meta.url), "utf8");
  assert.match(page, /<meta name="robots" content="noindex/);
  assert.doesNotMatch(page, /<script[^>]+src=/);
  assert.doesNotMatch(page, /innerHTML/);
  for (const route of ["/resolve", "/countries/", "/holidays?", "/holidays.ics", "/markets?"]) assert.ok(page.includes(route), route);
  for (const code of ["400", "404", "429"]) assert.ok(page.includes(`<code>${code}</code>`), code);
});
