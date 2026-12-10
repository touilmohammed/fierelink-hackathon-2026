// Quatre niveaux d'accès : public et bénévole sans compte ; artisan (compte créé lui-même, validé par l'admin) ;
// admin (centre de contrôle). L'admin envoie un formulaire à l'artisan (espace + e-mail préparé), l'artisan répond.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const email = `potiere-${Date.now()}@exemple.fr`;

  // --- Public : pas de compte, le bouton « Espace pro » mène à la connexion ; le bénévole s'inscrit sans compte ---
  const pub = await newPage({ login: false });
  await pub.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await pub.waitForSelector(".stand-pin");
  // Thème clair par défaut ; le bouton (au clavier) passe en sombre.
  assert.equal(await pub.$eval(".theme-toggle", (el) => el.getAttribute("aria-label")), "Activer le thème sombre");
  await pub.focus(".theme-toggle");
  await pub.keyboard.press("Enter");
  await pub.waitForSelector('html[data-theme="dark"]');
  assert.equal(await pub.$eval("body", (el) => getComputedStyle(el).backgroundColor), "rgb(18, 22, 20)");
  assert.equal(await pub.$eval("html", (el) => getComputedStyle(el).colorScheme), "dark");
  assert.equal(await pub.$eval('meta[name="theme-color"]', (el) => el.content), "#121614");
  await clickText(pub, "Espace pro", ".top-actions button");
  await pub.waitForSelector(".pro-gate #pro-email");
  assert.ok(await pub.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await pub.$eval(".pro-form button[type=submit]", (el) => getComputedStyle(el).backgroundColor), "rgb(147, 193, 162)");
  assert.equal(await pub.$eval(".pro-gate .seg button.on", (el) => getComputedStyle(el).backgroundColor), "rgb(147, 193, 162)");
  await pub.goto(`${base}/#organiser/carte`, { waitUntil: "domcontentloaded" });
  await pub.reload({ waitUntil: "domcontentloaded" });
  await pub.waitForSelector(".pro-gate");
  assert.equal(await pub.$(".org-panel"), null, "pas de centre de contrôle sans compte");
  assert.equal(await pub.$eval(".pro-access", (el) => getComputedStyle(el).backgroundColor), "rgb(25, 30, 27)");
  assert.equal(await pub.$eval(".theme-toggle", (el) => el.title), "Activer le thème clair");
  await shot(pub, "connexion");
  await clickText(pub, "S'inscrire comme bénévole", ".pro-volunteer button");
  await pub.waitForSelector("#vol-firstname");
  assert.equal(await pub.$eval(".volunteer-form", (el) => getComputedStyle(el).backgroundColor), "rgb(25, 30, 27)");
  await pub.click(".theme-toggle");
  await pub.waitForSelector('html[data-theme="light"]');
  assert.equal(await pub.$eval(".volunteer-form", (el) => getComputedStyle(el).backgroundColor), "rgb(255, 253, 248)");
  assert.match(pub.url(), /\/join\/festa-legnu-demo$/);

  // --- Artisan : crée son compte, reste en attente ---
  const art = await newPage({ login: false, isolated: true });
  await art.goto(`${base}/#pro`, { waitUntil: "domcontentloaded" });
  await art.waitForSelector(".pro-gate");
  await clickText(art, "Créer un compte artisan", ".pro-gate .seg button");
  await art.waitForSelector("#pro-business");
  for (const [id, v] of [["name", "Lisa Pieri"], ["business", "Poterie Pieri"], ["craft", "Potière"], ["town", "Corte"], ["phone", "06 98 76 54 32"], ["email", email], ["password", "court"]]) {
    await art.type(`#pro-${id}`, v);
  }
  await art.click(".pro-form button[type=submit]");
  await art.waitForSelector("#pro-password-error");
  assert.match(await art.$eval("#pro-password-error", (e) => e.textContent), /au moins 8 caractères/);
  assert.equal(await art.$eval("#pro-password", (el) => el.getAttribute("aria-describedby")), "pro-password-error");
  await art.click("#pro-password", { clickCount: 3 });
  await art.type("#pro-password", "Terracotta1");
  await shot(art, "creation-compte-artisan");
  await art.click(".pro-form button[type=submit]");
  await art.waitForSelector(".pending-card");
  assert.equal(await art.$eval(".pending-card", (el) => getComputedStyle(el).backgroundColor), "rgb(255, 253, 248)");
  assert.match(await art.$eval(".pending-card", (e) => e.textContent), /en attente de validation/);
  assert.equal(await art.$(".artisan-inbox"), null, "pas de formulaires avant validation");
  await art.click(".theme-toggle");
  await art.waitForSelector('html[data-theme="dark"]');
  assert.equal(await art.$eval(".pending-card", (el) => getComputedStyle(el).backgroundColor), "rgb(25, 30, 27)");
  await shot(art, "artisan-en-attente");
  // Un artisan n'ouvre pas le centre de contrôle, même par lien direct
  await art.goto(`${base}/#organiser/artisans`, { waitUntil: "domcontentloaded" });
  await art.reload({ waitUntil: "domcontentloaded" });
  await art.waitForSelector(".pending-card");
  assert.equal(await art.$(".org-shell"), null);
  assert.equal((await art.evaluate(() => fetch("/api/admin/artisans").then((r) => r.status))), 403);

  // --- Admin : valide le compte, envoie un formulaire ---
  const adm = await newPage({ isolated: true });
  await adm.goto(`${base}/#organiser/artisans`, { waitUntil: "domcontentloaded" });
  const row = `.artisan-row[data-email="${email}"]`;
  await adm.waitForSelector(row);
  assert.match(await adm.$eval(row, (e) => e.textContent), /Poterie Pieri[\s\S]*En attente[\s\S]*Potière · Corte/);
  await shot(adm, "admin-artisans");
  await clickText(adm, "Valider", `${row} button`);
  await adm.waitForFunction((sel) => document.querySelector(sel)?.textContent.includes("Validé"), {}, row);

  await clickText(adm, "Nouveau formulaire", "#artisan-forms button");
  await adm.type("#form-title", "Participation 2027");
  await adm.type("#form-message", "Merci de répondre avant le 1er juin.");
  await adm.type(".question input", "Besoin d'électricité ?");
  await clickText(adm, "Oui / non", ".question .seg button");
  await clickText(adm, "Ajouter une question", ".form-editor button");
  const questions = await adm.$$(".question input");
  await questions[1].type("Mètres linéaires");
  await adm.evaluate(() => [...document.querySelectorAll(".question")][1].querySelectorAll(".seg button")[3].click()); // Nombre
  await clickText(adm, "Poterie Pieri", ".recipients button");
  await shot(adm, "admin-nouveau-formulaire");
  await clickText(adm, "Créer et envoyer", ".form-editor button");
  await adm.waitForSelector(".mail-ready a");
  const mail = await adm.$eval(".mail-ready a", (a) => a.getAttribute("href"));
  assert.ok(mail.startsWith(`mailto:?bcc=${encodeURIComponent(email)}&subject=Participation%202027&body=`), mail);
  assert.match(decodeURIComponent(mail), /Merci de répondre avant le 1er juin\.[\s\S]*#pro$/);
  assert.match(await adm.$eval(".sent-form", (e) => e.textContent), /Participation 2027[\s\S]*0\/1 réponse/);

  // --- Artisan : validé, il voit le formulaire et répond ---
  await art.goto(`${base}/#pro`, { waitUntil: "domcontentloaded" });
  await art.reload({ waitUntil: "domcontentloaded" });
  await art.waitForSelector(".form-card");
  assert.equal(await art.$(".pending-card"), null);
  assert.match(await art.$eval(".form-card", (e) => e.textContent), /Participation 2027[\s\S]*À remplir[\s\S]*avant le 1er juin/);
  await clickText(art, "Ouvrir", ".form-card button");
  await clickText(art, "Oui", ".form-answer .choice button");
  await art.type(".form-answer input[type=number]", "4");
  await shot(art, "artisan-formulaire");
  await clickText(art, "Envoyer mes réponses", ".form-answer button");
  await art.waitForFunction(() => /Répondu le/.test(document.querySelector(".form-card")?.textContent ?? ""));
  await clickText(art, "IT", ".langs button");
  assert.match(await art.$eval(".artisan-inbox h2", (e) => e.textContent), /Moduli ricevuti/);
  await clickText(art, "FR", ".langs button");

  // --- Admin : lit la réponse ---
  await adm.reload({ waitUntil: "domcontentloaded" });
  await adm.waitForSelector(".sent-form");
  assert.match(await adm.$eval(".sent-form", (e) => e.textContent), /1\/1 réponse/);
  await clickText(adm, "Ouvrir", ".sent-form button");
  const answers = await adm.$eval(".sent-form .response", (e) => e.textContent);
  assert.match(answers, /Besoin d'électricité \?Oui/);
  assert.match(answers, /Mètres linéaires4/);
  await adm.evaluate(() => document.querySelector(".sent-form").scrollIntoView());
  await shot(adm, "admin-reponses");

  // --- Suspension : l'artisan perd l'accès ---
  await clickText(adm, "Suspendre", `${row} button`);
  await wait(300);
  await art.reload({ waitUntil: "domcontentloaded" });
  await art.waitForSelector(".pro-gate #pro-email");
  return "public et bénévole sans compte, artisan (création → validation → formulaire → réponse → suspension), admin";
}
