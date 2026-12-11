import type { Lang } from "@fierelink/shared";
import { createTransport } from "nodemailer";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  ready: boolean;
  send(email: OutgoingEmail): Promise<void>;
}

const COPY: Record<Lang, { greeting: string; intro: string; form: string; respond: string; signIn: string }> = {
  fr: {
    greeting: "Bonjour",
    intro: "Un nouveau formulaire est à remplir dans votre espace artisan FiereLink.",
    form: "Formulaire",
    respond: "Répondre au formulaire",
    signIn: "Connectez-vous avec votre compte artisan pour y répondre.",
  },
  co: {
    greeting: "Bonghjornu",
    intro: "Un novu furmulariu hè da empie in u vostru spaziu d'artigianu FiereLink.",
    form: "Furmulariu",
    respond: "Risponde à u furmulariu",
    signIn: "Cunnettitevi cù u vostru contu d'artigianu per risponde.",
  },
  en: {
    greeting: "Hello",
    intro: "A new form is ready in your FiereLink craftsperson area.",
    form: "Form",
    respond: "Answer the form",
    signIn: "Sign in with your craftsperson account to respond.",
  },
  it: {
    greeting: "Buongiorno",
    intro: "Un nuovo modulo è disponibile nella tua area artigiano FiereLink.",
    form: "Modulo",
    respond: "Rispondi al modulo",
    signIn: "Accedi con il tuo account artigiano per rispondere.",
  },
};

/** PUBLIC_APP_URL, sinon l'adresse publique fournie automatiquement par Render (RENDER_EXTERNAL_URL). */
export function buildFormResponseUrl(formId: string, configuredUrl = process.env.PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL): string | undefined {
  const base = configuredUrl?.trim() || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
  if (!base) return undefined;

  try {
    const url = new URL(base);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return undefined;
    url.pathname = "/";
    url.search = "";
    url.searchParams.set("form", formId);
    url.hash = "pro";
    return url.href;
  } catch {
    return undefined;
  }
}

export function buildFormInvitation(
  input: { recipientName: string; recipientEmail: string; title: string; message: string; url: string; lang: Lang },
): OutgoingEmail {
  const copy = COPY[input.lang];
  return {
    to: input.recipientEmail,
    subject: `FiereLink — ${input.title}`,
    text: [
      `${copy.greeting} ${input.recipientName},`,
      "",
      copy.intro,
      `${copy.form} : ${input.title}`,
      ...(input.message ? ["", input.message] : []),
      "",
      `${copy.respond} :`,
      input.url,
      "",
      copy.signIn,
    ].join("\n"),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function createGmailApiEmailSender(
  config: {
    user?: string;
    clientId?: string;
    clientSecret?: string;
    refreshToken?: string;
    fetch?: typeof globalThis.fetch;
  } = {},
): EmailSender {
  const user = (config.user ?? process.env.GMAIL_USER)?.trim();
  const clientId = config.clientId ?? process.env.GMAIL_CLIENT_ID;
  const clientSecret = config.clientSecret ?? process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = config.refreshToken ?? process.env.GMAIL_REFRESH_TOKEN;
  const fetcher = config.fetch ?? globalThis.fetch;
  const credentials = user && clientId && clientSecret && refreshToken
    ? { user, clientId, clientSecret, refreshToken }
    : undefined;
  const ready = Boolean(credentials);
  const composer = createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  let cachedToken: { value: string; expiresAt: number } | undefined;
  let refreshInProgress: Promise<string> | undefined;

  const getAccessToken = async (): Promise<string> => {
    if (!credentials) throw new Error("email_not_configured");
    if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
    if (refreshInProgress) return refreshInProgress;

    refreshInProgress = (async () => {
      const response = await fetcher("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: credentials.clientId,
          client_secret: credentials.clientSecret,
          refresh_token: credentials.refreshToken,
          grant_type: "refresh_token",
        }),
      });
      if (!response.ok) {
        await response.arrayBuffer();
        throw new Error(`gmail_oauth_failed_${response.status}`);
      }

      const payload: unknown = await response.json();
      if (!isRecord(payload) || typeof payload.access_token !== "string"
        || typeof payload.expires_in !== "number" || !Number.isFinite(payload.expires_in) || payload.expires_in <= 0) {
        throw new Error("gmail_oauth_invalid_response");
      }
      cachedToken = { value: payload.access_token, expiresAt: Date.now() + payload.expires_in * 1000 };
      return cachedToken.value;
    })().finally(() => { refreshInProgress = undefined; });

    return refreshInProgress;
  };

  return {
    ready,
    async send(email) {
      if (!credentials) throw new Error("email_not_configured");

      const composed = await composer.sendMail({ ...email, from: credentials.user });
      if (!Buffer.isBuffer(composed.message)) throw new Error("gmail_message_composition_failed");
      const raw = composed.message.toString("base64url");
      const accessToken = await getAccessToken();
      const response = await fetcher("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
        body: JSON.stringify({ raw }),
      });
      await response.arrayBuffer();
      if (!response.ok) throw new Error(`gmail_send_failed_${response.status}`);
    },
  };
}
