// NOXEL NEXUS — normes commerciales et confiance (v3) : 15 vérifications sur des pages fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const t = require("../dist/nexus/trust.js");

const GOOD_HOME = `<!doctype html><html lang="fr"><head><title>Toitures Bélanger</title>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness","name":"Toitures Bélanger","legalName":"Toitures Bélanger inc.","areaServed":"Estrie"}</script></head>
<body><header><a href="/soumission">Demander une soumission</a><a href="/a-propos">À propos</a></header>
<main><h1>Couvreurs à Sherbrooke depuis 1998</h1><p>Licence RBQ 1234-5678-90. Réponse en 24 h.</p>
<p>Bardeaux : à partir de 4 500 $, taxes en sus. Garantie de 10 ans sur la main-d'œuvre.</p>
<section><h2>Témoignages</h2><p>« Travail propre. » Julie, Magog</p><a href="https://g.page/r/abc">Voir nos avis Google</a></section>
<form action="/envoyer"><input name="nom"><input type="email" name="courriel"><textarea name="message"></textarea>
<label><input type="checkbox" name="infolettre"> Infolettre</label><button>Envoyer</button>
<p>Vos renseignements personnels servent seulement à vous répondre (politique de confidentialité).</p></form></main>
<footer>info@toituresbelanger.ca · 125, rue King Ouest, Sherbrooke J1H 1P1 · <a href="/conditions">Conditions d'utilisation</a> · <a href="/annulation">Politique d'annulation</a></footer>
</body></html>`;

const BAD_HOME = `<html><body><h1>Le meilleur magasin, résultats garantis!</h1>
<p>Plus que 3 en stock! Offre se termine ce soir. Le moins cher en ville, n° 1 au Québec.</p>
<div class="countdown-timer"></div><p>Chandail 39,99 $</p><a href="/cart">Panier</a>
<img src="http://cdn.example.com/a.jpg">
<form><input name="a"><input name="b"><input name="c"><input name="d"><input name="e"><input name="f"><input name="g"><input name="h"><input name="i">
<input type="checkbox" name="promo" checked></form></body></html>`;

const run = (html, extra = {}) =>
  t.trustFrom({ site: "https://exemple.ca/", finalUrl: extra.finalUrl ?? "https://exemple.ca/", headers: {}, pages: [{ url: "https://exemple.ca/", html }], ...extra });
const by = (r, code) => r.checks.find((c) => c.code === code);

test("a clear, honest service site passes nearly everything", () => {
  const r = run(GOOD_HOME);
  assert.equal(r.checks.length, 15);
  assert.equal(r.isShop, false);
  for (const code of ["identity", "contact", "prices", "refund", "terms", "delivery", "warranty", "reviews", "expertise", "cta", "urgency", "promises", "form", "security"]) {
    assert.equal(by(r, code).status, "ok", code);
  }
  assert.equal(by(r, "ad_match").status, "na");
  assert.equal(r.score, 100);
  assert.match(r.disclaimer.fr, /pas un avis juridique/);
});

test("a pushy shop: false urgency, big promises, pre-ticked box, no policies, mixed content", () => {
  const r = run(BAD_HOME);
  assert.equal(r.isShop, true);
  assert.equal(by(r, "urgency").status, "warn");
  assert.ok(by(r, "urgency").evidence.some((e) => /plus que 3/i.test(e)));
  assert.equal(by(r, "promises").status, "fail");
  assert.equal(by(r, "form").status, "fail");
  assert.equal(by(r, "refund").status, "fail");
  assert.equal(by(r, "terms").status, "fail");
  assert.equal(by(r, "prices").status, "warn"); // prix sans taxes
  assert.equal(by(r, "security").status, "warn"); // contenu mixte
  assert.ok(r.score < 40, String(r.score));
});

test("HTTP site fails security; search forms are ignored", () => {
  const r = run(`<html><body><form role="search"><input type="search" name="q"></form><a href="mailto:a@b.ca">Écrivez-nous</a></body></html>`, { finalUrl: "http://exemple.ca/" });
  assert.equal(by(r, "security").status, "fail");
  assert.equal(by(r, "form").status, "na");
});

test("ad and landing page: matching offer passes, missing price fails", () => {
  const ok = run(GOOD_HOME, { adText: "Toitures Bélanger : couvreurs à Sherbrooke, soumission gratuite, garantie 10 ans" });
  assert.equal(by(ok, "ad_match").status, "ok");
  const bad = run(GOOD_HOME, { adText: "Toiture complète 2 999 $ à Sherbrooke" });
  assert.equal(by(bad, "ad_match").status, "fail");
  assert.ok(by(bad, "ad_match").evidence.some((e) => /2999\$/.test(e)));
});

test("pages picked after the home page: same site only, useful pages first", () => {
  const links = t.anchors(
    `<a href="/nous-joindre">Nous joindre</a><a href="https://facebook.com/x">Facebook</a><a href="/a-propos">À propos</a>
     <a href="/politique-de-retour">Retours</a><a href="/cgv">CGV</a><a href="/doc.pdf">Conditions (PDF)</a><a href="/livraison">Livraison</a>`,
    "https://exemple.ca/"
  );
  assert.deepEqual(t.pickPages("https://exemple.ca/", links), [
    "https://exemple.ca/nous-joindre",
    "https://exemple.ca/a-propos",
    "https://exemple.ca/politique-de-retour",
    "https://exemple.ca/cgv",
    "https://exemple.ca/livraison",
  ]);
});

test("advertising standards on the home page text, when regions are given", () => {
  const r = run(`<html><body><h1>The best eco-friendly toys for kids</h1><a href="/shop">Shop now</a></body></html>`, { adRegions: ["CA-QC", "CN"] });
  assert.ok(r.adFindings.some((f) => f.region === "CA-QC" && f.code === "children"));
  assert.ok(r.adFindings.some((f) => f.region === "CN" && f.code === "superlative"));
  assert.equal(run("<html><body>x</body></html>").adFindings, undefined);
  assert.deepEqual(t.cleanAdRegions(["CA-QC", "ZZ", "CA-QC", "EU"]), ["CA-QC", "EU"]);
  assert.deepEqual(t.cleanAdRegions("US,xx"), ["US"]);
});

test("elements and useful pages for the radar, sector comparator and trust file", () => {
  const r = run(GOOD_HOME);
  assert.equal(r.elements.experience, true); // depuis 1998
  assert.equal(r.elements.certification, true); // RBQ
  assert.equal(r.elements.guarantee, true);
  assert.equal(r.elements.testimonials, true);
  assert.equal(r.elements.indicative_price, true);
  assert.equal(r.elements.contact_form, true);
  assert.equal(r.elements.faq, false);
  assert.equal(r.elements.for_who, false);
  assert.equal(r.found.terms, "https://exemple.ca/conditions");
  assert.equal(r.found.refund, "https://exemple.ca/annulation");
  assert.equal(r.found.about, "https://exemple.ca/a-propos");
  assert.match(r.found.reviews, /g\.page/);
  assert.equal(run(BAD_HOME).elements.returns, false);
});

test("real-site fixes: negated or legal-text matches are not proof, map directions are not reviews", () => {
  const html = `<html><body><p>Aucune certification n'est requise pour essayer le tir.</p>
<p>We grant you a license to use the service.</p>
<a href="https://www.google.ca/maps/dir//Champ+de+tir">Itinéraire</a><h2>Avis</h2><p>« Super » Julie</p></body></html>`;
  const r = run(html);
  assert.equal(by(r, "expertise").status, "warn");
  assert.equal(r.elements.certification, false);
  assert.equal(by(r, "reviews").status, "warn"); // témoignage sans source vérifiable
  assert.equal(r.found.reviews, undefined);
  const ok = run(`<html><body><p>Entrepreneur certifié, licence RBQ 1234-5678-90, membre de l'APCHQ.</p></body></html>`);
  assert.equal(by(ok, "expertise").status, "ok");
  assert.equal(ok.elements.certification, true);
  assert.deepEqual(t.negFree("pas de garantie, mais une garantie de 5 ans", /garantie/i), ["garantie"]);
});
