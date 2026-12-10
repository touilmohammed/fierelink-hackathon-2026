// Scénario : le plan modifié par l'organisateur est partagé par le serveur (et non plus seulement
// par le stockage du navigateur) : un visiteur sur un autre appareil voit le stand ajouté.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const admin = await newPage();
  const count = (p) => p.$$eval(".stand-pin:not(.ghost)", (e) => e.length);
  await admin.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await admin.waitForSelector(".stand-pin");
  await wait(800);
  assert.equal(await count(admin), 26);

  // Pas encore de plan sur le serveur : le visiteur part du plan de départ.
  const missing = await fetch(`${base}/api/fairs/festa/plan`);
  assert.equal(missing.status, 404, "aucun plan enregistré au départ");

  await clickText(admin, "Ajouter un stand");
  await clickText(admin, "Produits du terroir");
  await admin.tap(".map");
  await wait(300);
  await clickText(admin, "C'est le bon endroit");
  await admin.type(".field input", "Fromagerie partagée");
  await clickText(admin, "Enregistrer");
  await wait(1800); // envoi groupé après 800 ms
  assert.equal(await count(admin), 27, "stand ajouté");

  const saved = await (await fetch(`${base}/api/fairs/festa/plan`)).json();
  assert.equal(saved.data.stands.length, 40, "plan enregistré sur le serveur (26 + 13 stands des deux sites + 1)");
  assert.ok(saved.data.stands.some((s) => s.name === "Fromagerie partagée"));

  // Autre appareil : contexte de navigateur séparé (aucun stockage local commun), sans compte.
  const visitor = await newPage({ login: false, isolated: true });
  await visitor.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".stand-pin");
  await wait(1200);
  assert.equal(await visitor.$$eval(".stand-pin", (e) => e.length), 27, "le visiteur voit le stand ajouté");
  await shot(visitor, "visiteur-autre-appareil");

  // Un visiteur ne peut pas écrire le plan.
  const refused = await visitor.evaluate(async () =>
    (await fetch("/api/fairs/festa/plan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: { stands: [], zones: [], overlays: [], program: [] } }) })).status);
  assert.equal(refused, 401, "écriture refusée sans compte admin");

  // Remise à zéro par l'organisateur : le visiteur revient au plan de départ au rechargement.
  await admin.evaluate(() => fetch("/api/fairs/festa/plan", { method: "DELETE" }));
  await visitor.reload({ waitUntil: "domcontentloaded" });
  await visitor.waitForSelector(".stand-pin");
  await wait(1200);
  assert.equal(await visitor.$$eval(".stand-pin", (e) => e.length), 26, "retour au plan de départ");

  return "ajout organisateur → serveur → visiteur sur un autre appareil, écriture refusée, remise à zéro";
}
