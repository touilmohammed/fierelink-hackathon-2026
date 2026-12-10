import { describe, expect, it } from "vitest";
import { HttpError, fetchJson } from "./http";

describe("fetchJson", () => {
  it("transforme une panne réseau en HttpError (→ 502 côté API)", async () => {
    await expect(fetchJson("http://127.0.0.1:9/x", { timeoutMs: 2000 })).rejects.toBeInstanceOf(HttpError);
  });
});
