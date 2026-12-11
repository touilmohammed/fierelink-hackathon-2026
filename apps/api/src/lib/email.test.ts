import { afterEach, describe, expect, it, vi } from "vitest";
import { buildFormInvitation, buildFormResponseUrl, createGmailApiEmailSender } from "./email";

function fakeFetch(responses: Response[]) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    const response = responses.shift();
    if (!response) throw new Error("unexpected_fetch");
    return response;
  };
  return { calls, fetch };
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("invitations par e-mail", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("crée un lien vers le formulaire ciblé dans l'espace artisan", () => {
    vi.stubEnv("RENDER_EXTERNAL_URL", undefined);
    expect(buildFormResponseUrl("form-123", "https://fierelink.example")).toBe("https://fierelink.example/?form=form-123#pro");
    expect(buildFormResponseUrl("form-123", "javascript:alert(1)")).toBeUndefined();
  });

  it.each(["http://localhost:5173", "http://127.0.0.1:5173", "http://[::1]:5173", "   ", "invalide"])("utilise l'URL Render quand PUBLIC_APP_URL vaut %j", (configuredUrl) => {
    vi.stubEnv("PUBLIC_APP_URL", configuredUrl);
    vi.stubEnv("RENDER_EXTERNAL_URL", "https://fierelink-demo.onrender.com");
    expect(buildFormResponseUrl("form-123")).toBe("https://fierelink-demo.onrender.com/?form=form-123#pro");
  });

  it("utilise le domaine public personnalisé s'il est configuré sur Render", () => {
    vi.stubEnv("PUBLIC_APP_URL", "https://fierelink.example");
    vi.stubEnv("RENDER_EXTERNAL_URL", "https://fierelink-demo.onrender.com");
    expect(buildFormResponseUrl("form-123")).toBe("https://fierelink.example/?form=form-123#pro");
  });

  it("permet localhost en développement et exige une URL publique en production", () => {
    vi.stubEnv("PUBLIC_APP_URL", undefined);
    vi.stubEnv("RENDER_EXTERNAL_URL", undefined);
    vi.stubEnv("NODE_ENV", "development");
    expect(buildFormResponseUrl("form-123")).toBe("http://localhost:5173/?form=form-123#pro");
    vi.stubEnv("NODE_ENV", "production");
    expect(buildFormResponseUrl("form-123", "http://localhost:5173")).toBeUndefined();
  });

  it("compose une invitation adressée à un artisan", () => {
    expect(buildFormInvitation({
      recipientName: "Lisa",
      recipientEmail: "lisa@example.com",
      title: "Participation",
      message: "Répondez avant vendredi.",
      url: "https://fierelink.example/?form=form-123#pro",
      lang: "fr",
    })).toMatchObject({
      to: "lisa@example.com",
      subject: "FiereLink — Participation",
      text: expect.stringContaining("Répondez avant vendredi."),
    });
  });

  it("envoie via Gmail API avec OAuth et réutilise le jeton d'accès", async () => {
    const { calls, fetch } = fakeFetch([
      jsonResponse({ access_token: "access-token", expires_in: 3600 }),
      jsonResponse({ id: "message-1" }),
      jsonResponse({ id: "message-2" }),
    ]);
    const sender = createGmailApiEmailSender({
      user: "sender@gmail.com",
      clientId: " client-id ",
      clientSecret: "client-secret\n",
      refreshToken: " refresh-token ",
      fetch,
    });
    expect(sender.ready).toBe(true);
    await sender.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." });
    await sender.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." });

    expect(calls.map((call) => call.url)).toEqual([
      "https://oauth2.googleapis.com/token",
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    ]);
    const oauthBody = new URLSearchParams(String(calls[0].init?.body));
    expect(oauthBody.get("client_id")).toBe("client-id");
    expect(oauthBody.get("client_secret")).toBe("client-secret");
    expect(oauthBody.get("refresh_token")).toBe("refresh-token");
    expect(new Headers(calls[1].init?.headers).get("authorization")).toBe("Bearer access-token");
    const request = JSON.parse(String(calls[1].init?.body)) as { raw: string };
    const message = Buffer.from(request.raw, "base64url").toString("utf8");
    expect(message).toContain("From: sender@gmail.com");
    expect(message).toContain("To: lisa@example.com");
  });

  it("refuse un envoi sans configuration OAuth complète", async () => {
    const sender = createGmailApiEmailSender({ user: "sender@gmail.com", clientId: "client-id", clientSecret: "client-secret", refreshToken: "   " });
    expect(sender.ready).toBe(false);
    expect(sender.missingVariables).toEqual(["GMAIL_REFRESH_TOKEN"]);
    await expect(sender.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." }))
      .rejects.toThrow("email_not_configured");
  });

  it("signale les échecs du rafraîchissement OAuth et de Gmail API", async () => {
    const oauthFailure = createGmailApiEmailSender({
      user: "sender@gmail.com",
      clientId: "client-id",
      clientSecret: "client-secret",
      refreshToken: "refresh-token",
      fetch: fakeFetch([jsonResponse({ error: "invalid_grant", error_description: "détail confidentiel" }, 400)]).fetch,
    });
    await expect(oauthFailure.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." }))
      .rejects.toThrow(/^gmail_oauth_failed_400_invalid_grant$/);

    const gmailFailure = createGmailApiEmailSender({
      user: "sender@gmail.com",
      clientId: "client-id",
      clientSecret: "client-secret",
      refreshToken: "refresh-token",
      fetch: fakeFetch([jsonResponse({ access_token: "access-token", expires_in: 3600 }), new Response("", { status: 403 })]).fetch,
    });
    await expect(gmailFailure.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." }))
      .rejects.toThrow("gmail_send_failed_403");
  });
});
