import { describe, expect, it } from "vitest";
import { HttpError, fetchJson } from "./http";

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

describe("fetchJson", () => {
  it("transforme une réponse 200 non JSON (page d'erreur XML) en HttpError", async () => {
    const server = createServer((_req, res) => res.end('<?xml version="1.0"?><error/>')).listen(0);
    const port = (server.address() as AddressInfo).port;
    await expect(fetchJson(`http://127.0.0.1:${port}/`)).rejects.toBeInstanceOf(HttpError);
    server.close();
  });

  it("transforme une panne réseau en HttpError (→ 502 côté API)", async () => {
    await expect(fetchJson("http://127.0.0.1:9/x", { timeoutMs: 2000 })).rejects.toBeInstanceOf(HttpError);
  });
});
