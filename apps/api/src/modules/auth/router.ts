/**
 * Connexion (admin, artisan), création de compte artisan, validation des artisans
 * et formulaires admin → artisans. Monté sur /api dans apps/api/src/app.ts.
 *
 * Session : cookie HttpOnly SameSite=Strict (illisible par le JavaScript de la page,
 * jamais envoyé par un autre site, ce qui protège aussi les envois POST/PATCH).
 */
import {
  ArtisanDecisionSchema,
  ArtisanSignupInputSchema,
  CreateFormInputSchema,
  FormAnswersInputSchema,
  LoginInputSchema,
  SetAccountStatusInputSchema,
  type ArtisanForm,
  type ArtisanDecision,
  type ArtisanFormWithResponses,
  type ArtisanInboxItem,
  type FormEmailDelivery,
  type Role,
} from "@fierelink/shared";
import { randomUUID } from "node:crypto";
import { Router, type Request, type RequestHandler, type Response } from "express";
import { z } from "zod";
import { buildFormInvitation, buildFormResponseUrl, createGmailApiEmailSender, type EmailSender } from "../../lib/email";
import { rateLimit } from "../../lib/security";
import {
  SESSION_TTL_MS,
  AccountEmailTaken,
  addAccount,
  checkCredentials,
  closeSession,
  openSession,
  publicAccount,
  sessionAccount,
  type AuthStore,
  type StoredAccount,
} from "./store";
import { PushEndpointInput, PushSubscriptionInput, type ArtisanPush } from "./push";

export const SESSION_COOKIE = "fl_session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Identifiant mal formé : traité comme introuvable (et jamais envoyé à la base). */
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.get("cookie") ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = req.secure ? "; Secure" : "";
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`);
}
const clearSessionCookie = (res: Response) =>
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);

/**
 * Réservé à un rôle. 401 sans session valide, 403 pour un autre rôle ou un compte pas encore validé.
 * Le compte connecté est disponible dans res.locals.account.
 */
export function requireRole(store: AuthStore, role: Role, { activeOnly = true } = {}): RequestHandler {
  return async (req, res, next) => {
    const account = await sessionAccount(store, readCookie(req, SESSION_COOKIE));
    if (!account) return void res.status(401).json({ error: "login_required" });
    if (account.role !== role) return void res.status(403).json({ error: "forbidden" });
    if (activeOnly && account.status !== "active") return void res.status(403).json({ error: "account_pending" });
    res.locals.account = account;
    next();
  };
}

export interface AuthRouterOptions {
  limits?: { logins?: number; signups?: number };
  emailSender?: EmailSender;
  publicAppUrl?: string;
  push?: ArtisanPush;
}

const sameOrigin: RequestHandler = (req, res, next) => {
  const origin = req.get("origin");
  const fetchSite = req.get("sec-fetch-site");
  if ((fetchSite && fetchSite !== "same-origin" && fetchSite !== "none")
    || (origin && origin !== `${req.protocol}://${req.get("host")}`)) {
    return void res.status(403).json({ error: "forbidden_origin" });
  }
  next();
};

const alreadyDecided = (res: Response) => res.status(409).json({ error: "artisan_already_decided" });

export function authRouter(store: AuthStore, opts: AuthRouterOptions = {}): Router {
  const r = Router();
  const admin = requireRole(store, "admin");
  const artisan = requireRole(store, "artisan");
  const emailSender = opts.emailSender ?? createGmailApiEmailSender();
  // 10 essais de connexion par IP et par 10 minutes : contre l'essai systématique des mots de passe.
  const loginLimit = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.logins ?? 10 });
  const signupLimit = rateLimit({ windowMs: 10 * 60_000, max: opts.limits?.signups ?? 10 });
  const pushLimit = rateLimit({ windowMs: 60_000, max: 30, key: (_req, res) => res.locals.account.id });

  async function decideArtisan(id: string, status: ArtisanDecision, res: Response) {
    const updated = await store.compareArtisanStatus(id, "pending", status, res.locals.account.id);
    if (!updated) return void alreadyDecided(res);
    res.json({ account: publicAccount(updated) });
  }

  // ---------- Session ----------

  r.post("/auth/login", loginLimit, async (req, res) => {
    const { email, password } = LoginInputSchema.parse(req.body);
    const account = await checkCredentials(store, email, password);
    if (!account) return void res.status(401).json({ error: "invalid_credentials" });
    if (account.status === "suspended") return void res.status(403).json({ error: "account_suspended" });
    setSessionCookie(req, res, await openSession(store, account.id));
    res.json({ account: publicAccount(account) });
  });

  r.post("/auth/logout", sameOrigin, async (req, res) => {
    const token = readCookie(req, SESSION_COOKIE);
    const device = PushEndpointInput.safeParse(req.body);
    if (device.success && opts.push) {
      try {
        const account = await sessionAccount(store, token);
        if (account?.role === "admin") await opts.push.remove(account.id, device.data.endpoint);
      } catch {
        console.warn("[push] Désactivation serveur indisponible à la déconnexion");
      }
    }
    await closeSession(store, token);
    clearSessionCookie(res);
    res.status(204).end();
  });

  r.get("/auth/me", async (req, res) => {
    const account = await sessionAccount(store, readCookie(req, SESSION_COOKIE));
    if (!account) return void res.status(401).json({ error: "login_required" });
    res.json({ account: publicAccount(account) });
  });

  /** L'artisan crée son compte : en attente jusqu'à validation par un admin. Il est connecté tout de suite pour voir où en est sa demande. */
  r.post("/auth/signup", signupLimit, async (req, res) => {
    const input = ArtisanSignupInputSchema.parse(req.body);
    if (await store.findByEmail(input.email)) return void res.status(409).json({ error: "email_taken" });
    const account = await addAccount(store, { ...input, role: "artisan", status: "pending" }).catch((error: unknown) => {
      if (error instanceof AccountEmailTaken) return null;
      throw error;
    });
    if (!account) return void res.status(409).json({ error: "email_taken" });
    void opts.push?.artisanRegistered(account.id).catch(() => console.warn("[push] Diffusion indisponible"));
    setSessionCookie(req, res, await openSession(store, account.id));
    res.status(201).json({ account: publicAccount(account) });
  });

  // ---------- Admin : artisans ----------

  r.get("/admin/artisans", admin, async (_req, res) => {
    res.json({ artisans: (await store.listArtisans()).map(publicAccount) });
  });

  r.post("/admin/artisans/:id/decision", admin, sameOrigin, async (req, res) => {
    const { status } = z.object({ status: ArtisanDecisionSchema }).parse(req.body);
    const target = isUuid(req.params.id) ? await store.getAccount(req.params.id) : undefined;
    if (!target || target.role !== "artisan") return void res.status(404).json({ error: "not_found" });
    await decideArtisan(target.id, status, res);
  });

  r.patch("/admin/artisans/:id", admin, sameOrigin, async (req, res) => {
    const { status, expectedStatus } = SetAccountStatusInputSchema.extend({
      expectedStatus: z.enum(["active", "suspended"]).optional(),
    }).parse(req.body);
    const target = isUuid(req.params.id) ? await store.getAccount(req.params.id) : undefined;
    if (!target || target.role !== "artisan") return void res.status(404).json({ error: "not_found" });
    if (expectedStatus && target.status !== expectedStatus) return void alreadyDecided(res);
    if (target.status === "rejected") return void alreadyDecided(res);
    if (target.status === "pending") {
      if (status === "active") return void await decideArtisan(target.id, status, res);
      return void res.status(409).json({ error: "artisan_pending_decision_required" });
    }
    if (target.status === status) return void res.json({ account: publicAccount(target) });
    const updated = await store.compareArtisanStatus(target.id, target.status, status, res.locals.account.id);
    if (!updated) return void alreadyDecided(res);
    if (status === "suspended") await store.deleteAccountSessions(target.id);
    res.json({ account: publicAccount(updated) });
  });

  r.get("/admin/push/config", admin, (_req, res) => {
    res.set("Cache-Control", "no-store").json({ publicKey: opts.push?.publicKey ?? null });
  });

  r.put("/admin/push/subscription", admin, sameOrigin, pushLimit, async (req, res) => {
    if (!opts.push?.publicKey) return void res.status(503).json({ error: "push_unavailable" });
    await opts.push.save(res.locals.account.id, PushSubscriptionInput.parse(req.body));
    res.status(204).end();
  });

  r.delete("/admin/push/subscription", admin, sameOrigin, pushLimit, async (req, res) => {
    const { endpoint } = PushEndpointInput.parse(req.body);
    await opts.push?.remove(res.locals.account.id, endpoint);
    res.status(204).end();
  });

  // ---------- Admin : formulaires ----------

  const withResponses = async (form: ArtisanForm): Promise<ArtisanFormWithResponses> => {
    const accounts = await Promise.all(form.recipientIds.map((id) => store.getAccount(id)));
    const recipients = accounts
      .filter((a): a is StoredAccount => !!a)
      .map(({ id, name, business, email }) => ({ id, name, business, email }));
    return { ...form, recipients, responses: await store.listResponses(form.id) };
  };

  r.get("/admin/forms", admin, async (_req, res) => {
    res.json({ forms: await Promise.all((await store.listForms()).map(withResponses)) });
  });

  r.post("/admin/forms", admin, async (req, res) => {
    const input = CreateFormInputSchema.parse(req.body);
    const recipientIds = [...new Set(input.recipientIds)];
    const accounts = await Promise.all(recipientIds.map((id) => (isUuid(id) ? store.getAccount(id) : undefined)));
    const unknown = recipientIds.filter((_id, i) => accounts[i]?.role !== "artisan" || accounts[i]?.status !== "active");
    if (unknown.length) return void res.status(400).json({ error: "invalid_recipients", ids: unknown });
    const form: ArtisanForm = {
      id: randomUUID(),
      title: input.title,
      message: input.message,
      fields: input.fields.map((f) => ({ ...f, id: randomUUID() })),
      recipientIds,
      createdAt: new Date().toISOString(),
    };
    await store.insertForm(form);
    const formWithRecipients = await withResponses(form);
    const responseUrl = buildFormResponseUrl(form.id, opts.publicAppUrl);
    const delivery: FormEmailDelivery = { sentRecipientIds: [], failedRecipientIds: [] };
    if (!emailSender.ready || !responseUrl) {
      delivery.failedRecipientIds = formWithRecipients.recipients.map((recipient) => recipient.id);
      delivery.failureReason = "not_configured";
    } else {
      for (let i = 0; i < formWithRecipients.recipients.length; i += 3) {
        const batch = formWithRecipients.recipients.slice(i, i + 3);
        const results = await Promise.all(batch.map(async (recipient) => {
          try {
            await emailSender.send(buildFormInvitation({
              recipientName: recipient.name,
              recipientEmail: recipient.email,
              title: form.title,
              message: form.message,
              url: responseUrl,
              lang: input.lang ?? "fr",
            }));
            return { id: recipient.id, sent: true };
          } catch (error) {
            console.error(`[e-mail] envoi du formulaire ${form.id} au destinataire ${recipient.id} impossible:`,
              error instanceof Error ? error.message : error);
            return { id: recipient.id, sent: false };
          }
        }));
        for (const result of results) {
          (result.sent ? delivery.sentRecipientIds : delivery.failedRecipientIds).push(result.id);
        }
      }
      if (delivery.failedRecipientIds.length) delivery.failureReason = "provider_error";
    }
    res.status(201).json({ form: formWithRecipients, delivery });
  });

  // ---------- Artisan : formulaires reçus ----------

  r.get("/artisan/forms", artisan, async (_req, res) => {
    const me = res.locals.account as StoredAccount;
    const mine = (await store.listForms()).filter((f) => f.recipientIds.includes(me.id));
    // Les autres destinataires ne sont jamais montrés à l'artisan.
    const forms: ArtisanInboxItem[] = await Promise.all(mine.map(async ({ recipientIds: _others, ...f }) => {
      const response = await store.getResponse(f.id, me.id);
      return { ...f, recipientIds: [me.id], ...(response ? { response } : {}) };
    }));
    res.json({ forms });
  });

  r.put("/artisan/forms/:id/response", artisan, async (req, res) => {
    const me = res.locals.account as StoredAccount;
    const form = isUuid(req.params.id) ? await store.getForm(req.params.id) : undefined;
    if (!form || !form.recipientIds.includes(me.id)) return void res.status(404).json({ error: "not_found" });
    const { answers } = FormAnswersInputSchema.parse(req.body);
    const known = new Set(form.fields.map((f) => f.id));
    const clean = Object.fromEntries(Object.entries(answers).filter(([k]) => known.has(k)).map(([k, v]) => [k, v.trim()]));
    const response = { formId: form.id, artisanId: me.id, answers: clean, submittedAt: new Date().toISOString() };
    await store.upsertResponse(response);
    res.json({ response });
  });

  return r;
}
