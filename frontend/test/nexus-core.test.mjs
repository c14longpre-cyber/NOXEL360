// NOXEL NEXUS — calendrier des fêtes et profils de marché (src/nexus-core, .js produit par tsc).
import { test } from "node:test";
import assert from "node:assert/strict";
import { easterSunday, holidaysFor, holidaysToIcs, mondayBeforeMay25, nthWeekday } from "../src/nexus-core/holidays.js";
import { MARKETS, exportMarketProfile } from "../src/nexus-core/markets.js";

const dates = (region, year, kind) =>
  Object.fromEntries(holidaysFor(region, year).filter((h) => !kind || h.kind === kind).map((h) => [h.name.fr, h.date]));

test("Easter and moving holidays", () => {
  assert.deepEqual(easterSunday(2026), { m: 4, d: 5 });
  assert.deepEqual(easterSunday(2027), { m: 3, d: 28 });
  assert.equal(mondayBeforeMay25(2026), "2026-05-18");
  assert.equal(mondayBeforeMay25(2027), "2027-05-24");
  assert.equal(nthWeekday(2026, 10, 1, 2), "2026-10-12"); // Action de grâce
  assert.equal(nthWeekday(2026, 11, 4, 4), "2026-11-26"); // Thanksgiving US
  assert.equal(nthWeekday(2026, 5, 1, -1), "2026-05-25"); // Memorial Day
});

test("Quebec holidays 2027", () => {
  const qc = dates("CA-QC", 2027, "statutory");
  assert.equal(qc["Fête nationale du Québec (Saint-Jean-Baptiste)"], "2027-06-24");
  assert.equal(qc["Journée nationale des patriotes"], "2027-05-24");
  assert.equal(qc["Vendredi saint ou lundi de Pâques"], "2027-03-26");
  assert.equal(qc["Action de grâce"], "2027-10-11");
  assert.equal(qc["Lendemain de Noël"], undefined, "Boxing Day is not a statutory holiday in Quebec");
});

test("France, Black Friday and the .ics export", () => {
  const fr = dates("FR", 2027);
  assert.equal(fr["Ascension"], "2027-05-06");
  assert.equal(fr["Lundi de Pentecôte"], "2027-05-17");
  assert.equal(fr["Fête des Mères"], "2027-05-30");
  assert.equal(dates("CA-ON", 2026)["Vendredi fou (Black Friday)"], "2026-11-27");
  const ics = holidaysToIcs("CA-QC", 2027, "fr");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270624\r\nDTEND;VALUE=DATE:20270625/);
});

test("market profiles export for NOXEL MARKETING", () => {
  assert.ok(MARKETS.every((m) => m.holidayRegion && m.locale && m.languages.length));
  const p = exportMarketProfile(["CA-QC", "FR", "nope"], "fr");
  assert.equal(p.markets.length, 2);
  assert.equal(p.markets[0].locale, "fr-CA");
  assert.match(p.markets[0].vocabulary[0], /courriel/);
});
