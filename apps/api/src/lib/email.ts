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

export function createGmailEmailSender(
  config: {
    user?: string;
    appPassword?: string;
    sendMail?: (message: OutgoingEmail & { from: string }) => Promise<unknown>;
  } = {},
): EmailSender {
  const user = (config.user ?? process.env.GMAIL_USER)?.trim();
  const appPassword = (config.appPassword ?? process.env.GMAIL_APP_PASSWORD)?.replace(/\s/g, "");
  const ready = Boolean(user && appPassword);
  const transporter = ready && !config.sendMail
    ? createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass: appPassword } })
    : undefined;
  const sendMail = config.sendMail ?? (transporter ? (message) => transporter.sendMail(message) : undefined);

  return {
    ready,
    async send(email) {
      if (!user || !appPassword || !sendMail) throw new Error("email_not_configured");
      await sendMail({ ...email, from: user });
    },
  };
}
