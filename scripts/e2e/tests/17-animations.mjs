// Animations légères : boussole du logo et du bandeau, soulignement des onglets, et coupure totale
// quand le système demande moins de mouvement (prefers-reduced-motion).
import assert from "node:assert/strict";

export default async function ({ base, newPage, wait }) {
  // 1) Animations actives (ordinateur : bandeau visible sur Plan, Programme et Infos).
  const page = await newPage({ login: false, mobile: false, motion: true });
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stand-pin");

  // Logo : un tour appliqué, puis terminé (l'attribut disparaît à la fin de l'animation).
  await page.click(".visitor-brand");
  const started = await page.evaluate(() => {
    const mark = document.querySelector(".visitor-mark");
    return { flag: mark.hasAttribute("data-spin"), anims: mark.getAnimations().map((a) => a.animationName) };
  });
  assert.ok(started.flag && started.anims.includes("fl-spin"), "le logo tourne au clic");
  await page.waitForFunction(() => !document.querySelector(".visitor-mark").hasAttribute("data-spin"), { timeout: 2000 });
  assert.equal(await page.$eval(".visitor-mark", (el) => el.getAnimations().length), 0, "tour du logo terminé");
  assert.match(page.url(), /#plan$/, "le logo ramène toujours au plan");

  // Logo au clavier (Entrée) : même tour.
  await page.focus(".visitor-brand");
  await page.keyboard.press("Enter");
  assert.ok(await page.$eval(".visitor-mark", (el) => el.hasAttribute("data-spin")), "le logo tourne avec Entrée");

  // Petite boussole du bandeau, sur les trois écrans, jamais sur la carte.
  for (const hash of ["#plan", "#programme", "#meteo"]) {
    await page.goto(`${base}/${hash}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".band-compass");
    const box = await page.evaluate(() => {
      const c = document.querySelector(".band-compass").getBoundingClientRect();
      const map = document.querySelector(".visitor-map-canvas")?.getBoundingClientRect();
      const overMap = map ? !(c.right <= map.left || c.left >= map.right || c.bottom <= map.top || c.top >= map.bottom) : false;
      return { w: c.width, h: c.height, overMap, label: document.querySelector(".band-compass").getAttribute("aria-label") };
    });
    assert.ok(box.w >= 48 && box.h >= 48, `${hash} : cible de 48 px (${box.w}x${box.h})`);
    assert.ok(!box.overMap, `${hash} : la boussole n'est pas sur la carte`);
    assert.ok(box.label, `${hash} : boussole nommée`);
    await page.click(".band-compass");
    assert.ok(await page.$eval(".band-compass .compass-rose", (el) => el.hasAttribute("data-spin")), `${hash} : la boussole tourne`);
    await page.waitForFunction(() => !document.querySelector(".band-compass .compass-rose").hasAttribute("data-spin"), { timeout: 2000 });
  }

  // Soulignement des onglets : il glisse sous l'onglet actif (transform seulement).
  const under = await page.evaluate(() => {
    const ind = document.querySelector(".tab-indicator").getBoundingClientRect();
    const on = document.querySelector(".visitor-tabs button.on").getBoundingClientRect();
    return { dl: Math.abs(ind.left - on.left), dw: Math.abs(ind.width - on.width) };
  });
  assert.ok(under.dl <= 1 && under.dw <= 1, `soulignement aligné sur l'onglet actif (${JSON.stringify(under)})`);
  await page.close();

  // 2) Mouvement réduit : aucune animation, ni au clic ni au changement d'écran.
  const calm = await newPage({ login: false, mobile: false });
  await calm.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await calm.waitForSelector(".band-compass");
  const before = await calm.$eval(".band-compass .compass-needle", (el) => el.style.transform);
  await calm.click(".band-compass");
  await calm.click(".visitor-brand");
  await calm.waitForSelector(".stand-pin");
  await calm.goto(`${base}/#plus`, { waitUntil: "domcontentloaded" });
  await calm.waitForSelector(".more-page");
  await wait(50);
  assert.equal(await calm.evaluate(() => document.getAnimations().length), 0, "aucune animation en mouvement réduit");
  await calm.goto(`${base}/#programme`, { waitUntil: "domcontentloaded" });
  await calm.waitForSelector(".band-compass");
  await calm.click(".band-compass");
  const after = await calm.$eval(".band-compass .compass-needle", (el) => el.style.transform);
  assert.notEqual(after, before, "en mouvement réduit, l'aiguille change de position sans rotation animée");
  assert.equal(await calm.evaluate(() => document.getAnimations().length), 0, "toujours aucune animation");
  await calm.close();

  return "logo et boussoles : tour joué puis terminé ; soulignement aligné ; rien d'animé en mouvement réduit";
}
