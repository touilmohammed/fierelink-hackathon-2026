import { existsSync, readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { createApp } from "./app";
import { MemoryCache, setFallbackSnapshot } from "./lib/cache";

// .env à la racine du dépôt (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL…). Absent en production :
// l'hébergeur fournit les variables directement.
try { process.loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url))); } catch { /* pas de fichier .env */ }

const SNAPSHOT = new URL("../data/demo-snapshot.json", import.meta.url);
if (existsSync(SNAPSHOT)) {
  const snapshot = JSON.parse(readFileSync(SNAPSHOT, "utf-8")) as Record<string, unknown>;
  setFallbackSnapshot(snapshot);
  console.log(`Instantané de démo chargé (${Object.keys(snapshot).length} réponses de secours)`);
}

// --web (ou SERVE_WEB=1) : l'API sert aussi le front construit (npm run demo à la racine).
const webDist = process.env.SERVE_WEB || process.argv.includes("--web") ? fileURLToPath(new URL("../../web/dist", import.meta.url)) : undefined;
if (webDist && !existsSync(`${webDist}/index.html`)) console.warn("--web : apps/web/dist introuvable, lancer d'abord npm run build -w @fierelink/web");

const port = Number(process.env.PORT ?? 3000);
// En mode démo, on écoute sur le réseau local pour que les téléphones sur le même Wi-Fi puissent se connecter.
const host = process.env.HOST ?? (webDist ? "0.0.0.0" : "localhost");
createApp(new MemoryCache(), { webDist }).listen(port, host, () => {
  console.log(`FiereLink sur http://localhost:${port}`);
  if (host === "0.0.0.0") {
    const lan = Object.values(networkInterfaces()).flat()
      .filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => `http://${i!.address}:${port}`);
    for (const url of lan) console.log(`  depuis un téléphone sur le même Wi-Fi : ${url}`);
  }
});
