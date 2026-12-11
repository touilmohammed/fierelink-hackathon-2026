/**
 * Mesure du générateur de visuels, par la vraie route HTTP (session admin de démo, stockage en mémoire,
 * légende de repli : aucun appel à l'API Claude). Usage : npx tsx scripts/measure-visuals.ts [dossier]
 * Avec un dossier, enregistre aussi un exemple PNG par format.
 */
import { writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app";
import { DEMO_ADMIN } from "../src/modules/auth/store";

const out = process.argv[2];
const RUNS = 10;
const server = createApp(undefined, { db: null, publicAppUrl: "https://fierelink-364a.onrender.com", visuals: { caption: {}, perMinute: 1000 } }).listen(0);
await new Promise((resolve) => server.once("listening", resolve));
const root = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const login = await fetch(`${root}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(DEMO_ADMIN) });
const cookie = login.headers.get("set-cookie")!.split(";")[0];

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const format of ["carre", "story"] as const) {
  const wall: number[] = [];
  const image: number[] = [];
  let size = 0;
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    const res = await fetch(`${root}/api/fairs/festa/visuals`, {
      method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ format, lang: "fr" }),
    });
    const body = (await res.json()) as { image: string; timings: { imageMs: number } };
    wall.push(performance.now() - t0);
    image.push(body.timings.imageMs);
    const png = Buffer.from(body.image.split(",")[1], "base64");
    size = png.length;
    if (out && i === 0) writeFileSync(`${out}/exemple-${format}.png`, png);
  }
  console.log(`${format} : 1er appel ${Math.round(wall[0])} ms (polices chargées), puis médiane ${Math.round(median(wall.slice(1)))} ms par requête dont ${median(image.slice(1))} ms d'image · PNG ${Math.round(size / 1024)} Ko`);
}
server.close();
