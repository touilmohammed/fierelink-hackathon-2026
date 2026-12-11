import type { Lang } from "@fierelink/shared";
import { api } from "../../api";

const OWNER_KEY = "fierelink-push-owner";

export function pushSupported() {
  return window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function pushOwner(): string | null {
  try { return localStorage.getItem(OWNER_KEY); } catch { return null; }
}

export function setPushOwner(accountId: string | null) {
  try {
    if (accountId === null) localStorage.removeItem(OWNER_KEY);
    else localStorage.setItem(OWNER_KEY, accountId);
  } catch { /* Stockage local indisponible. */ }
}

export async function saveDevice(subscription: PushSubscription, lang: Lang) {
  const { keys } = subscription.toJSON();
  if (!keys?.p256dh || !keys.auth) throw new Error("Missing push keys");
  await api.savePushSubscription({ endpoint: subscription.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, lang });
}

export function applicationKey(key: string) {
  return Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
}

export function matchesKey(subscription: PushSubscription, key: Uint8Array) {
  const buffer = subscription.options.applicationServerKey;
  if (!buffer) return false;
  const current = new Uint8Array(buffer);
  return current.length === key.length && current.every((byte, index) => byte === key[index]);
}

export async function detachPushDevice(): Promise<string | undefined> {
  setPushOwner(null);
  if (!pushSupported()) return undefined;
  const registration = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  const subscription = await registration?.pushManager.getSubscription().catch(() => null);
  if (subscription) await subscription.unsubscribe().catch(() => undefined);
  return subscription?.endpoint;
}
