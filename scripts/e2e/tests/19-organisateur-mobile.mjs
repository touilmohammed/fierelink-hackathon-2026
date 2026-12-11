// Espace organisateur sur téléphone (390 × 844) : accès depuis la vue visiteur, connexion, menu, les 9 sections, Communiquer.
import assert from "node:assert/strict";

const SECTIONS = ["Tableau de bord", "Mes foires", "Programme", "Zones et stands", "Postes et besoins",
  "Planning des bénévoles", "Équipe", "Communiquer", "Artisans"];

export default async function ({ base, newPage, shot, wait }) {
  const page = await newPage({ login: false });
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  const noHorizontalScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  // Vue visiteur : lien « Organisateur » visible dans l'en-tête, il mène à la connexion.
  await page.goto(`${base}/#plan`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".visitor-header .org-link", { visible: true });
  await shot(page, "visiteur-lien");
  await page.click(".visitor-header .org-link");
  await page.waitForSelector("#pro-email", { visible: true });
  await page.type("#pro-email", "admin@fierelink.demo");
  await page.type("#pro-password", "FiereLink2027");
  await page.click(".pro-form button[type=submit]");
  await page.waitForSelector(".org-shell .org-menu-btn", { visible: true });
  assert.equal(await page.$eval(".org-side", (e) => getComputedStyle(e).display), "none", "barre latérale remplacée par le menu sous 900 px");
  assert.ok(await noHorizontalScroll(), "tableau de bord sans défilement horizontal");

  // Menu : modal, 9 entrées, entrée active marquée, focus gardé, Échap ferme et rend le focus au bouton.
  await page.focus(".org-menu-btn");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".org-menu[open]");
  const menu = await page.evaluate(() => {
    const d = document.querySelector(".org-menu");
    const items = [...d.querySelectorAll(".org-menu-nav button")];
    return { modal: d.matches(":modal"), count: items.length, current: d.querySelector("[aria-current=page]")?.textContent,
      inside: d.contains(document.activeElement), minH: Math.min(...items.map((b) => b.getBoundingClientRect().height)) };
  });
  assert.ok(menu.modal, "menu modal");
  assert.equal(menu.count, 9, "9 entrées");
  assert.match(menu.current, /Tableau de bord/, "entrée active marquée");
  assert.ok(menu.inside, "focus dans le menu");
  assert.ok(menu.minH >= 44, `cibles de 44 px (${menu.minH})`);
  await shot(page, "menu");
  for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
  assert.ok(await page.evaluate(() => document.querySelector(".org-menu").contains(document.activeElement)), "Tab reste dans le menu");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".org-menu"), { timeout: 2000 });
  assert.ok(await page.evaluate(() => document.activeElement?.classList.contains("org-menu-btn")), "focus rendu au bouton Menu");

  // Tap sur le fond (bande à droite du tiroir) : fermeture.
  await page.click(".org-menu-btn");
  await page.waitForSelector(".org-menu[open]");
  await page.mouse.click(380, 400);
  await page.waitForFunction(() => !document.querySelector(".org-menu"), { timeout: 2000 });

  // Chaque entrée : le menu se ferme, la section s'affiche, aucun défilement horizontal de la page.
  for (const label of SECTIONS) {
    await page.click(".org-menu-btn");
    await page.waitForSelector(".org-menu[open]");
    await page.evaluate((t) => [...document.querySelectorAll(".org-menu-nav button")].find((b) => b.textContent.includes(t)).click(), label);
    await page.waitForFunction(() => !document.querySelector(".org-menu"), { timeout: 2000 });
    await wait(300);
    assert.match(await page.$eval(".org-top-title h1", (e) => e.textContent), new RegExp(label), `section ${label}`);
    assert.ok(await noHorizontalScroll(), `${label} : pas de défilement horizontal`);
    const tiny = await page.evaluate(() => [...document.querySelectorAll(".org-main input:not([type=checkbox]):not([type=radio]), .org-main select, .org-main textarea")]
      .filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).length);
    assert.equal(tiny, 0, `${label} : champs à 16 px au moins`);
  }

  // Communiquer : génération, aperçu pleine largeur, légende modifiable, actions empilées, partage avec repli.
  await page.click(".org-menu-btn");
  await page.waitForSelector(".org-menu[open]");
  await page.evaluate(() => [...document.querySelectorAll(".org-menu-nav button")].find((b) => b.textContent.includes("Communiquer")).click());
  await page.waitForSelector(".communicate button.big-btn");
  await page.click(".communicate button.big-btn");
  await page.waitForSelector(".visual-result img.visual-preview", { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector(".visual-result img.visual-preview").complete);
  const review = await page.$(".review-box input[type=checkbox]");
  if (review) await review.click();
  const layout = await page.evaluate(() => {
    const img = document.querySelector(".visual-preview").getBoundingClientRect();
    const panel = document.querySelector(".visual-result").getBoundingClientRect();
    const buttons = [...document.querySelectorAll(".visual-actions button")].map((b) => b.getBoundingClientRect());
    return { imgW: img.width, panelW: panel.width, buttons: buttons.map((r) => ({ top: r.top, left: r.left, w: r.width, h: r.height })) };
  });
  assert.ok(layout.imgW >= layout.panelW - 60, `aperçu pleine largeur (${layout.imgW}/${layout.panelW})`);
  assert.equal(layout.buttons.length, 3, "Télécharger, Copier, Partager");
  assert.ok(layout.buttons.every((b, i) => i === 0 || b.top > layout.buttons[i - 1].top), "actions empilées");
  assert.ok(layout.buttons.every((b) => b.h >= 44 && Math.abs(b.w - layout.buttons[0].w) < 2), "actions pleine largeur, 44 px");
  await page.focus(".visual-result textarea");
  await page.evaluate(() => document.querySelector(".visual-result textarea").select());
  await page.keyboard.press("Backspace");
  await page.type(".visual-result textarea", "Légende modifiée");
  assert.equal(await page.$eval(".visual-result textarea", (e) => e.value), "Légende modifiée", "légende modifiable");
  assert.ok(await noHorizontalScroll(), "Communiquer : pas de défilement horizontal");
  await shot(page, "communiquer");

  // Partager : feuille du téléphone avec le fichier image quand elle existe…
  await page.evaluate(() => {
    window.__shared = null;
    navigator.canShare = (data) => !!data?.files?.length;
    navigator.share = async (data) => { window.__shared = { files: data.files.map((f) => f.type), text: data.text }; };
  });
  await page.evaluate(() => [...document.querySelectorAll(".visual-actions button")].find((b) => b.textContent.includes("Partager")).click());
  await page.waitForFunction(() => window.__shared, { timeout: 2000 });
  const shared = await page.evaluate(() => window.__shared);
  assert.match(shared.files[0], /^image\//, "partage du fichier image");
  assert.equal(shared.text, "Légende modifiée", "partage avec la légende modifiée");
  // … sinon, repli propre : téléchargement de l'image.
  await page.evaluate(() => {
    window.__downloaded = null;
    navigator.canShare = undefined;
    const original = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) window.__downloaded = this.download; else original.call(this); };
  });
  await page.evaluate(() => [...document.querySelectorAll(".visual-actions button")].find((b) => b.textContent.includes("Partager")).click());
  await page.waitForFunction(() => window.__downloaded, { timeout: 2000 });
  assert.match(await page.evaluate(() => window.__downloaded), /\.png$/, "repli : téléchargement de l'image");
  await page.close();
  return "390 × 844 : lien visiteur → connexion, menu (modal, Tab, Échap, fond), 9 sections sans défilement horizontal, Communiquer (aperçu, légende, actions empilées, partage et repli)";
}
