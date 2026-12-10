import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app";

describe("createApp avec le front construit", () => {
  let base = "";
  let close = () => {};
  beforeAll(async () => {
    const dist = mkdtempSync(path.join(tmpdir(), "fierelink-dist-"));
    writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>FiereLink</title>");
    writeFileSync(path.join(dist, "sw.js"), "// sw");
    mkdirSync(path.join(dist, "assets"));
    writeFileSync(path.join(dist, "assets", "app-abc.js"), "// js");
    const server = createApp(undefined, { webDist: dist }).listen(0);
    await new Promise((r) => server.once("listening", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    close = () => server.close();
  });
  afterAll(() => close());

  it("sert l'application pour un lien de QR code", async () => {
    const res = await fetch(`${base}/?site=abc`);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("FiereLink");
    expect(res.headers.get("cache-control")).toBe("no-cache");
  });

  it("ne met jamais le service worker en cache, mais les fichiers versionnés oui", async () => {
    expect((await fetch(`${base}/sw.js`)).headers.get("cache-control")).toBe("no-cache");
    expect((await fetch(`${base}/assets/app-abc.js`)).headers.get("cache-control")).toContain("immutable");
  });

  it("une route d'API inconnue reste une erreur JSON, pas la page", async () => {
    const res = await fetch(`${base}/api/inconnu`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("sert l'API comme avant", async () => {
    expect(await (await fetch(`${base}/health`)).json()).toMatchObject({ ok: true });
  });
});
