// Dialogues visiteur (agenda, accueil bénévole, fiche stand) et tracé d'exploration, animations actives.
import assert from "node:assert/strict";

export default async function ({ base, newPage, clickText, shot, wait }) {
  const page = await newPage({ login: false, mobile: false, motion: true });
  await page.setViewport({ width: 1280, height: 800 });

  // Agenda : ouverture animée, modal, Tab reste dans la boîte, Échap ferme et rend le focus.
  await page.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".program-day .program-item");
  await page.evaluate(() => {
    const button = [...document.querySelectorAll(".program-day .program-item button")].find((b) => b.textContent.includes("Agenda"));
    button.id = "agenda-opener";
    button.focus();
  });
  await page.keyboard.press("Enter");
  await page.waitForSelector(".fl-dialog[open]");
  const opened = await page.evaluate(() => {
    const d = document.querySelector(".fl-dialog");
    return { modal: d.matches(":modal"), aria: d.getAttribute("aria-modal"), title: document.getElementById(d.getAttribute("aria-labelledby"))?.textContent,
      anims: d.getAnimations().map((a) => a.animationName), inside: d.contains(document.activeElement) };
  });
  assert.ok(opened.modal && opened.aria === "true", "dialogue modal (aria-modal)");
  assert.ok(opened.title, "dialogue nommé par son titre");
  assert.ok(opened.anims.includes("fl-rise"), "ouverture animée");
  assert.ok(opened.inside, "focus dans le dialogue");
  assert.match(await page.evaluate(() => document.activeElement.textContent), /Ajouter à mon agenda/, "focus initial sur l'action principale");
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  assert.ok(await page.evaluate(() => document.querySelector(".fl-dialog").contains(document.activeElement)), "Tab reste dans le dialogue");
  await shot(page, "agenda");
  await page.keyboard.press("Escape");
  assert.ok(await page.evaluate(() => document.querySelector(".fl-dialog")?.hasAttribute("data-closing")), "fermeture animée");
  await page.waitForFunction(() => !document.querySelector(".fl-dialog"), { timeout: 2000 });
  assert.equal(await page.evaluate(() => document.activeElement?.id), "agenda-opener", "focus rendu au bouton Agenda");

  // Bénévole : accueil, Échap, focus rendu ; puis « Commencer » mène au parcours existant.
  await page.focus(".join-cta");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".volunteer-welcome[open]");
  const welcome = await page.$eval(".volunteer-welcome", (e) => e.textContent);
  assert.match(welcome, /18 ans/);
  assert.match(welcome, /Téléphone/);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Commencer", "focus initial sur « Commencer »");
  await shot(page, "accueil-benevole");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".fl-dialog"), { timeout: 2000 });
  assert.ok(await page.evaluate(() => document.activeElement?.classList.contains("join-cta")), "focus rendu à « Bénévole »");
  await page.click(".join-cta");
  await clickText(page, "Commencer", ".fl-dialog button");
  await page.waitForSelector("#vol-firstname");

  // Fiche stand : exposant et lieu, Échap ferme avec animation.
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");
  await clickText(page, "Artisanat du bois", ".chips button");
  await page.click(".visitor-stand-directory button");
  await page.waitForSelector(".sheet");
  assert.match(await page.$eval(".sheet", (e) => e.textContent), /Lieu.*Vezzani/s, "lieu affiché");
  assert.ok(await page.$eval(".sheet", (e) => e.getAnimations().some((a) => a.animationName === "fl-rise")), "fiche animée à l'ouverture");
  await page.keyboard.press("Escape");
  assert.ok(await page.evaluate(() => document.querySelector(".sheet")?.hasAttribute("data-closing")), "fiche animée à la fermeture");
  await page.waitForFunction(() => !document.querySelector(".sheet"), { timeout: 2000 });
  assert.equal(await page.$(".route-decoration:not([hidden]) svg"), null, "pas de tracé sur la carte");

  // Tracé : visible dans les marges, 3 points animés, aucun clic intercepté, pause si l'onglet est caché.
  const clickable = () => page.evaluate(() => {
    const missed = [];
    for (const el of document.querySelectorAll("button, a[href], select")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const x = Math.min(innerWidth - 1, r.left + r.width / 2), y = Math.min(innerHeight - 1, r.top + r.height / 2);
      const hit = document.elementFromPoint(x, y);
      if (hit?.closest(".route-decoration")) missed.push(el.textContent.trim().slice(0, 30));
    }
    return missed;
  });
  for (const hash of ["#programme", "#meteo"]) {
    await page.goto(`${base}/${hash}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".route-decoration svg");
    await wait(300);
    const route = await page.evaluate(() => ({
      dots: document.querySelectorAll(".route-dot").length,
      running: document.querySelectorAll(".route-dot").length && [...document.querySelectorAll(".route-dot")].every((d) => d.getAnimations().some((a) => a.playState === "running")),
      pe: getComputedStyle(document.querySelector(".route-decoration")).pointerEvents,
      hidden: document.querySelector(".route-decoration").getAttribute("aria-hidden"),
    }));
    assert.equal(route.dots, 3, `${hash} : trois points`);
    assert.ok(route.running, `${hash} : points en mouvement`);
    assert.equal(route.pe, "none");
    assert.equal(route.hidden, "true");
    assert.deepEqual(await clickable(), [], `${hash} : aucun bouton masqué par le tracé`);
  }
  await shot(page, "trace-1280");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  assert.ok(await page.evaluate(() => [...document.querySelectorAll(".route-dot")].every((d) => d.getAnimations().every((a) => a.playState === "paused"))), "pause quand l'onglet est caché");
  await page.close();

  // Téléphone : marges trop étroites, pas de tracé ; boutons tous accessibles.
  const phone = await newPage({ login: false, motion: true });
  for (const hash of ["#programme", "#meteo", "#plus"]) {
    await phone.goto(`${base}/${hash}`, { waitUntil: "domcontentloaded" });
    await phone.waitForSelector("main .list, main .more-page, main .weather, main section", { timeout: 5000 }).catch(() => {});
    await wait(200);
    assert.equal(await phone.$$eval(".route-dot", (d) => d.length), 0, `${hash} : pas de tracé sur téléphone`);
  }
  await phone.close();

  // Mouvement réduit : tracé visible mais immobile, aucune animation ; dialogues sans animation.
  const calm = await newPage({ login: false, mobile: false });
  await calm.setViewport({ width: 1280, height: 800 });
  await calm.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await calm.waitForSelector(".route-dot");
  await wait(200);
  assert.ok(await calm.$$eval(".route-dot", (d) => d.every((e) => e.style.transform.startsWith("translate("))), "points posés sur le tracé");
  await clickText(calm, "Agenda", ".program-day .program-item button");
  await calm.waitForSelector(".fl-dialog[open]");
  assert.equal(await calm.evaluate(() => document.getAnimations().length), 0, "aucune animation en mouvement réduit");
  await calm.keyboard.press("Escape");
  await calm.waitForFunction(() => !document.querySelector(".fl-dialog"), { timeout: 1000 });
  await calm.close();

  return "agenda et accueil bénévole (modal, Tab, Échap, focus rendu), fiche stand animée, tracé dans les marges sans clic intercepté, pause, mouvement réduit";
}
