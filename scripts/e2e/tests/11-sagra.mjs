// Ouverture internationale : la même application sur une sagra en Sardaigne (foire fictive, ?demo=sagra).
// Autre modèle (catégories), données en italien, sources hors Corse, inscriptions bénévoles propres,
// et aucune interférence avec la Festa (stockage séparé).
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage();
  const open = async (url) => { await page.goto(url, { waitUntil: "domcontentloaded" }); await page.reload({ waitUntil: "domcontentloaded" }); };
  await open(`${base}/?demo=sagra#plan`);
  await page.waitForSelector(".stand-pin");
  await wait(500);
  assert.equal(await page.$eval("h1", (e) => e.textContent), "Sagra dei Sapori di Barbagia");
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 16);
  assert.equal(await page.$(".sites"), null, "un seul site : pas de sélecteur");
  const chips = await page.$$eval(".chips button", (b) => b.map((x) => x.textContent.trim()));
  assert.ok(chips.some((c) => /Artisanat/.test(c)) && chips.some((c) => /Vins/.test(c)), `catégories du modèle sagra : ${chips}`);
  await page.type(".search input", "carasau");
  await wait(300);
  assert.match(await page.$eval(".search", (e) => e.textContent), /Pane carasau/);
  await shot(page, "plan-sagra");

  // Programme en italien, horloge de démo
  await open(`${base}/?demo=sagra&now=2027-09-18T11:00#programme`);
  await page.waitForSelector(".program-item");
  const live = await page.$$eval(".program-item.live h3", (e) => e.map((h) => h.textContent).sort());
  assert.deepEqual(live, ["Cottura del pane carasau", "Forgiatura di una lama"]);

  // Organisateur : sources hors Corse, postes bénévoles de la sagra, liens qui gardent ?demo=sagra
  const org = await newPage();
  await org.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true });
  });
  await org.goto(`${base}/?demo=sagra#organiser/carte`, { waitUntil: "domcontentloaded" });
  await org.waitForSelector(".org-panel");
  await org.waitForFunction(() => [...document.querySelectorAll(".org-panel button")].some((b) => b.textContent.includes("Bénévoles (7/21)")));
  assert.match(await org.$eval(".summary", (e) => e.textContent), /^16 stands/);
  assert.equal(await org.$(".audience"), null, "public potentiel : Corse uniquement");
  await clickText(org, "Sécurité, accès et météo");
  const checks = await org.$$eval(".checks li", (l) => l.map((x) => x.textContent).join("\n"));
  assert.doesNotMatch(checks, /agenda culturel de Corse/, "pas d'affirmation sur l'agenda hors Corse");
  assert.match(checks, /poste de secours/);
  await clickText(org, "Sécurité, accès et météo");
  await clickText(org, "Communiquer");
  const msg = await org.$eval("textarea.message", (e) => e.value);
  assert.match(msg, /^🌲 Sagra dei Sapori di Barbagia\n📅 18 et 19 septembre 2027 · 📍 Fonni — centro storico/);
  assert.ok(msg.endsWith(`${base}/?demo=sagra#programme`), "le lien garde la sagra");
  await clickText(org, "Appel aux bénévoles", ".choice button");
  assert.ok((await org.$eval("textarea.message", (e) => e.value)).endsWith(`${base}/join/sagra-barbagia-demo`));
  await shot(org, "organisateur-sagra");

  // Bénévole : inscription rangée sur la sagra, puis retour au plan de la sagra
  await page.bringToFront();
  await open(`${base}/?demo=sagra#plan`);
  await page.waitForSelector(".stand-pin");
  await clickText(page, "Bénévole");
  await page.waitForSelector("#vol-firstname");
  assert.match(page.url(), /\/join\/sagra-barbagia-demo$/);
  assert.match(await page.$eval(".top", (e) => e.textContent), /Sagra dei Sapori di Barbagia · Fonni/);
  await page.type("#vol-lastname", "Piras");
  await page.type("#vol-firstname", "Giulia");
  await page.type("#vol-age", "27");
  await page.type("#vol-phone", "+39 333 123 4567");
  await page.evaluate(() => document.querySelector(".chips-grid").querySelectorAll("button")[1].click()); // samedi matin
  await page.click("button[type=submit]");
  await page.waitForSelector(".pass-card", { timeout: 15000 });
  assert.match(await page.$eval(".pass-card", (e) => e.textContent), /Giulia Piras/);
  await shot(page, "inscription-sagra");
  // L'inscription est rangée sur la sagra, pas sur la Festa
  const sagraRoster = await (await fetch(`${base}/api/volunteers/sagra-barbagia-demo`, { headers: { "x-organizer-pin": "2027" } })).json();
  assert.deepEqual(sagraRoster.volunteers.map((v) => v.firstName), ["Giulia"]);
  const festaRoster = await (await fetch(`${base}/api/volunteers/festa-legnu-demo`, { headers: { "x-organizer-pin": "2027" } })).json();
  assert.equal(festaRoster.volunteers.length, 0);
  await clickText(page, "Retour au plan de la foire");
  await page.waitForSelector(".stand-pin");
  assert.match(page.url(), /\?demo=sagra/);
  assert.equal(await page.$$eval(".stand-pin", (e) => e.length), 16, "retour au plan de la sagra");

  // La Festa n'est pas touchée (stockage séparé)
  const festa = await newPage();
  await festa.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await festa.waitForSelector(".stand-pin");
  assert.equal(await festa.$eval("h1", (e) => e.textContent), "Festa di u Legnu è di a Furesta");
  assert.equal(await festa.$$eval(".stand-pin", (e) => e.length), 26);

  const reset = await fetch(`${base}/api/volunteers/demo/reset`, { method: "POST", headers: { "x-organizer-pin": "2027" } });
  assert.equal(reset.status, 204);
  return "16 stands, programme, organisateur hors Corse, bénévole sagra, Festa intacte";
}
