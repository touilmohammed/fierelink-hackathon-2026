import { LANGS, type Lang } from "@fierelink/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createECDH, randomUUID } from "node:crypto";
import { getVapidHeaders, sendNotification, type PushSubscription } from "web-push";
import { z } from "zod";
import { ok, okList } from "../../lib/supabase";
import type { AuthStore } from "./store";

function isPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname;
    return url.href === value && url.protocol === "https:" && !url.port && !url.username && !url.password && !url.hash
      && (host === "fcm.googleapis.com" || host === "updates.push.services.mozilla.com"
        || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com"));
  } catch {
    return false;
  }
}

const endpoint = z.string().max(2048).refine(isPushEndpoint);
const encoded = (length: number) => z.string().length(Math.ceil(length * 4 / 3)).regex(/^[A-Za-z0-9_-]+$/);

export const PushEndpointInput = z.object({ endpoint });
export const PushSubscriptionInput = PushEndpointInput.extend({
  keys: z.object({ p256dh: encoded(65), auth: encoded(16) }),
  lang: z.enum(LANGS),
});

type SubscriptionInput = z.infer<typeof PushSubscriptionInput>;
type SubscriptionRow = {
  id: string;
  endpoint: string;
  account_id: string;
  lang: Lang;
  p256dh: string;
  auth: string;
  updated_at: string;
};

interface PushStore {
  save(accountId: string, input: SubscriptionInput): Promise<void>;
  remove(accountId: string, endpoint: string): Promise<void>;
  list(): Promise<SubscriptionRow[]>;
  removeExpired(row: SubscriptionRow): Promise<void>;
}

function subscriptionRow(accountId: string, input: SubscriptionInput) {
  return {
    account_id: accountId, endpoint: input.endpoint, p256dh: input.keys.p256dh,
    auth: input.keys.auth, lang: input.lang, updated_at: new Date().toISOString(),
  };
}

export function createPushStore(db: SupabaseClient | null): PushStore {
  if (db) {
    const table = () => db.from("push_subscriptions");
    return {
      save: async (accountId, input) => { ok(await table().upsert(subscriptionRow(accountId, input), { onConflict: "endpoint" })); },
      remove: async (accountId, endpoint) => { ok(await table().delete().eq("account_id", accountId).eq("endpoint", endpoint)); },
      list: async () => okList(await table().select("id,endpoint,account_id,lang,p256dh,auth,updated_at,app_accounts!inner(role,status)")
        .eq("app_accounts.role", "admin").eq("app_accounts.status", "active").returns<SubscriptionRow[]>()),
      removeExpired: async (row) => {
        ok(await table().delete().eq("id", row.id).eq("updated_at", row.updated_at).eq("account_id", row.account_id));
      },
    };
  }

  const rows = new Map<string, SubscriptionRow>();
  return {
    save: async (accountId, input) => {
      rows.set(input.endpoint, { id: rows.get(input.endpoint)?.id ?? randomUUID(), ...subscriptionRow(accountId, input) });
    },
    remove: async (accountId, endpoint) => {
      if (rows.get(endpoint)?.account_id === accountId) rows.delete(endpoint);
    },
    list: async () => [...rows.values()],
    removeExpired: async (row) => { if (rows.get(row.endpoint) === row) rows.delete(row.endpoint); },
  };
}

type NativeText = { title: string; body: string; approve: string; reject: string };
const messages: Record<Lang, NativeText> = {
  fr: { title: "Nouvelle demande artisan", body: "Un nouvel artisan souhaite rejoindre FiereLink.", approve: "Valider", reject: "Refuser" },
  co: { title: "Nova dumanda d’artigianu", body: "Un novu artigianu vole entre in FiereLink.", approve: "Cunvalidà", reject: "Ricusà" },
  en: { title: "New craftsperson application", body: "A new craftsperson wants to join FiereLink.", approve: "Approve", reject: "Decline" },
  it: { title: "Nuova richiesta artigiano", body: "Un nuovo artigiano desidera unirsi a FiereLink.", approve: "Convalida", reject: "Rifiuta" },
};

export interface PushSender {
  publicKey: string;
  send(subscription: PushSubscription, payload: string): Promise<unknown>;
}

export function createVapidSender(env: NodeJS.ProcessEnv = process.env): PushSender | null {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  const subject = env.VAPID_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  try {
    const key = createECDH("prime256v1");
    key.setPrivateKey(Buffer.from(privateKey, "base64url"));
    if (key.getPublicKey().toString("base64url") !== publicKey) throw new Error();
    getVapidHeaders("https://fcm.googleapis.com", subject, publicKey, privateKey, "aes128gcm");
    return {
      publicKey,
      send: (subscription, payload) => sendNotification(subscription, payload, {
        TTL: 86_400, timeout: 8_000, vapidDetails: { subject, publicKey, privateKey },
      }),
    };
  } catch {
    console.warn("[push] Configuration VAPID invalide");
    return null;
  }
}

export function createPushService(auth: AuthStore, store: PushStore, sender: PushSender | null) {
  return {
    publicKey: sender?.publicKey ?? null,
    save: store.save,
    remove: store.remove,
    async artisanRegistered(artisanId: string) {
      if (!sender) return;
      const recipients = await store.list();
      const accounts = new Map<string, ReturnType<AuthStore["getAccount"]>>();
      for (let index = 0; index < recipients.length; index += 8) {
        await Promise.all(recipients.slice(index, index + 8).map(async (row) => {
          try {
            if (!isPushEndpoint(row.endpoint)) return await store.removeExpired(row);
            const lookup = accounts.get(row.account_id) ?? auth.getAccount(row.account_id);
            accounts.set(row.account_id, lookup);
            const account = await lookup;
            if (account?.role !== "admin" || account.status !== "active") return;
            await sender.send({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
              JSON.stringify({ type: "artisan-request", artisanId, ...messages[row.lang] }));
          } catch (error) {
            const status = (error as { statusCode?: number } | null)?.statusCode;
            if (status === 404 || status === 410) await store.removeExpired(row);
            else console.warn("[push] Envoi impossible", status ?? "");
          }
        }));
      }
    },
  };
}

export type ArtisanPush = ReturnType<typeof createPushService>;
