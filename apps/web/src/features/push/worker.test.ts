import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const source = readFileSync(new URL("../../../public/push-worker.js", import.meta.url), "utf8");
const artisanId = "c50cdf11-44b9-4bf1-9c58-b9be17459a71";

function worker() {
  const listeners = new Map<string, (event: unknown) => void>();
  const showNotification = vi.fn(async () => {});
  const openWindow = vi.fn(async () => {});
  const matchAll = vi.fn(async (): Promise<unknown[]> => []);
  runInNewContext(source, {
    URL,
    self: {
      addEventListener: (name: string, listener: (event: unknown) => void) => listeners.set(name, listener),
      registration: { scope: "https://fierelink.example/", showNotification },
      clients: { matchAll, openWindow },
    },
  });
  async function fire(name: string, event: object) {
    let task: Promise<unknown> | undefined;
    listeners.get(name)?.({ ...event, waitUntil: (promise: Promise<unknown>) => { task = promise; } });
    await task;
  }
  return { fire, showNotification, openWindow, matchAll };
}

it("affiche la notification système avec une clé stable et l’icône FiereLink", async () => {
  const sw = worker();
  await sw.fire("push", { data: { json: () => ({ type: "artisan-request", artisanId, title: "Demande", body: "Contenu", approve: "Valider", reject: "Refuser" }) } });
  expect(sw.showNotification).toHaveBeenCalledWith("Demande", {
    tag: "artisan-request-" + artisanId, icon: "/icon-192.png", body: "Contenu", data: { artisanId },
    actions: [{ action: "approve", title: "Valider" }, { action: "reject", title: "Refuser" }],
  });
  await sw.fire("push", { data: { json: () => ({ type: "artisan-request", artisanId: "../invalide" }) } });
  expect(sw.showNotification).toHaveBeenCalledTimes(1);
});

it("réutilise l’onglet FiereLink et transmet le refus comme une intention de navigation", async () => {
  const sw = worker();
  const focus = vi.fn(async () => {});
  const navigate = vi.fn(async () => ({ focus }));
  const close = vi.fn();
  sw.matchAll.mockResolvedValue([{ url: "https://fierelink.example/#plan", navigate }]);
  await sw.fire("notificationclick", { action: "reject", notification: { data: { artisanId }, close } });
  expect(close).toHaveBeenCalled();
  expect(focus).toHaveBeenCalled();
  expect(sw.openWindow).not.toHaveBeenCalled();
  expect(navigate).toHaveBeenCalledWith("https://fierelink.example/?artisan=" + artisanId + "&decision=reject#organiser/artisans");
  sw.matchAll.mockResolvedValue([]);
  await sw.fire("notificationclick", { action: "", notification: { data: { artisanId }, close } });
  expect(sw.openWindow).toHaveBeenCalledWith("https://fierelink.example/?artisan=" + artisanId + "#organiser/artisans");
});
