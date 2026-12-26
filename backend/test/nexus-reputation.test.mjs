// NOXEL NEXUS — réputation numérique, première version (v3) : ce que le site dit de l'entreprise.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const r = require("../dist/nexus/reputation.js");

const GOOD = `<html><head><meta property="og:site_name" content="Toitures Bélanger">
<script type="application/ld+json">{"@type":"LocalBusiness","name":"Toitures Bélanger","sameAs":["https://www.facebook.com/toituresbelanger","https://www.instagram.com/toituresbelanger"]}</script></head>
<body><a href="tel:+18195550101">819 555-0101</a> · 125, rue King Ouest, Sherbrooke J1H 1P1 · info@toituresbelanger.ca
<a href="https://www.facebook.com/toituresbelanger">Facebook</a><a href="https://www.instagram.com/toituresbelanger/">Instagram</a>
<a href="https://g.page/r/abc">Nos avis Google</a><footer>© 2026 Toitures Bélanger. Tous droits réservés.</footer></body></html>`;

const BAD = `<html><body><h1>Bienvenue</h1><p>Appelez le 819 555-0101 ou le 450 555-0199. Bureau J1H 1P1, entrepôt H2X 1Y4.</p>
<p>toitures.belanger@gmail.com</p><a href="https://www.facebook.com/sharer/sharer.php?u=x">Partager</a></body></html>`;

const run = (html, url = "https://toituresbelanger.ca/") => r.reputationFrom(url, [{ url, html }]);
const by = (rep, code) => rep.checks.find((c) => c.code === code);

test("a consistent business passes, and the external checks are listed as not done yet", () => {
  const rep = run(GOOD);
  for (const code of ["name", "nap", "email", "social", "same_as", "handles", "reviews_link"]) assert.equal(by(rep, code).status, "ok", code);
  assert.equal(rep.score, 100);
  assert.equal(rep.notYet.length, 5);
  assert.match(rep.disclaimer.fr, /pas encore vérifiés/);
});

test("mixed phones and postal codes, free email, no profiles", () => {
  const rep = run(BAD);
  assert.equal(by(rep, "nap").status, "warn");
  assert.equal(by(rep, "email").status, "warn");
  assert.equal(by(rep, "social").status, "fail"); // un bouton « Partager » n'est pas un profil
  assert.equal(by(rep, "same_as").status, "na");
  assert.equal(by(rep, "reviews_link").status, "warn");
  assert.ok(rep.score < 50, String(rep.score));
});

test("no phone at all is not a fault (nothing to compare)", () => {
  const rep = run(`<html><body>contact@exemple.ca <a href="https://www.linkedin.com/company/exemple">LinkedIn</a></body></html>`, "https://exemple.ca/");
  assert.equal(by(rep, "nap").status, "na");
  assert.equal(by(rep, "social").status, "warn");
  assert.equal(by(rep, "same_as").status, "warn");
});

test("phone and postal code parsing", () => {
  assert.deepEqual(r.phonesOf('<a href="tel:+1-819-555-0101">', "819.555.0101 et (819) 555-0101"), ["8195550101"]);
  assert.deepEqual(r.postalsOf("J1H 1P1, j1h1p1, H2X-1Y4"), ["J1H1P1", "H2X1Y4"]);
});

test("GET trust-check and reputation-check refuse a missing or private address", async () => {
  const express = require("express");
  const { nexusRouter } = require("../dist/nexus/nexus.routes.js");
  const app = express();
  app.use("/n", nexusRouter);
  const s = app.listen(0);
  await new Promise((ok) => s.once("listening", ok));
  const base = `http://127.0.0.1:${s.address().port}/n`;
  try {
    assert.equal((await fetch(`${base}/trust-check`)).status, 400);
    assert.equal((await fetch(`${base}/reputation-check?url=`)).status, 400);
    const priv = await fetch(`${base}/reputation-check?url=${encodeURIComponent("http://127.0.0.1:1/")}`);
    assert.equal(priv.status, 400);
  } finally {
    s.close();
  }
});

test("real-site fixes: two names differ = warn ; two phones are fine, three are not", () => {
  const two = run(`<html><head><meta property="og:site_name" content="NOXEL360"></head><body><footer>© 2026 Christian Longpré. Tous droits réservés.</footer></body></html>`, "https://christian-longpre.com/");
  assert.equal(by(two, "name").status, "warn");
  const phones2 = run(`<html><body>Réservations 819 555-0101, bureau 819 555-0202. J1H 1P1</body></html>`);
  assert.equal(by(phones2, "nap").status, "ok");
  assert.match(by(phones2, "nap").detail.fr, /Deux numéros/);
  const phones3 = run(`<html><body>819 555-0101, 819 555-0202, 819 555-0303</body></html>`);
  assert.equal(by(phones3, "nap").status, "warn");
});
