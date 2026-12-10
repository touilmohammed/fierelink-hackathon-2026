import { existsSync, readFileSync } from "node:fs";
import { createApp } from "./app";
import { setFallbackSnapshot } from "./lib/cache";

const SNAPSHOT = new URL("../data/demo-snapshot.json", import.meta.url);
if (existsSync(SNAPSHOT)) {
  const snapshot = JSON.parse(readFileSync(SNAPSHOT, "utf-8")) as Record<string, unknown>;
  setFallbackSnapshot(snapshot);
  console.log(`Instantané de démo chargé (${Object.keys(snapshot).length} réponses de secours)`);
}

const port = Number(process.env.PORT ?? 3000);
createApp().listen(port, () => console.log(`FiereLink API sur http://localhost:${port}`));
