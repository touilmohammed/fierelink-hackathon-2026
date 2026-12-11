import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";

const envPath = fileURLToPath(new URL("../../../.env", import.meta.url));
if (existsSync(envPath)) process.loadEnvFile(envPath);

const redirectUri = "http://localhost:3001/oauth2callback";
const scope = "https://www.googleapis.com/auth/gmail.send";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function waitForAuthorizationCode(authUrl: URL, expectedState: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const server = createServer((request, response) => {
      const callbackUrl = new URL(request.url ?? "/", redirectUri);
      if (callbackUrl.pathname !== "/oauth2callback") {
        response.writeHead(404).end("Not found");
        return;
      }

      const finish = (error?: Error, code?: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        server.close();
        if (error) reject(error);
        else if (code) resolve(code);
        else reject(new Error("oauth_callback_missing_code"));
      };

      if (callbackUrl.searchParams.get("state") !== expectedState) {
        response.writeHead(400, { "content-type": "text/plain; charset=utf-8" })
          .end("Invalid OAuth state. You can close this tab.");
        finish(new Error("oauth_state_mismatch"));
        return;
      }

      if (callbackUrl.searchParams.has("error")) {
        response.writeHead(400, { "content-type": "text/plain; charset=utf-8" })
          .end("Google authorization was not completed. You can close this tab.");
        finish(new Error("oauth_authorization_denied"));
        return;
      }

      const code = callbackUrl.searchParams.get("code");
      if (!code) {
        response.writeHead(400, { "content-type": "text/plain; charset=utf-8" })
          .end("Google did not return an authorization code. You can close this tab.");
        finish(new Error("oauth_callback_missing_code"));
        return;
      }

      response.writeHead(200, { "content-type": "text/plain; charset=utf-8" })
        .end("Google authorization received. You can close this tab and return to the terminal.");
      finish(undefined, code);
    });

    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      server.close();
      reject(new Error("oauth_callback_timeout"));
    }, 10 * 60_000);
    timeout.unref();

    server.once("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    server.listen(3001, "localhost", () => {
      console.log("Ouvre cette URL pour autoriser ton compte Google :\n");
      console.log(authUrl.href);
      console.log("\nEn attente du retour Google sur localhost:3001...");
    });
  });
}

async function exchangeCodeForRefreshToken(
  code: string,
  clientId: string,
  clientSecret: string,
): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) {
    await response.arrayBuffer();
    throw new Error(`oauth_exchange_failed_${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || typeof payload.refresh_token !== "string") {
    throw new Error("oauth_refresh_token_missing");
  }
  return payload.refresh_token;
}

async function main() {
  const clientId = process.env.GMAIL_CLIENT_ID?.trim();
  const clientSecret = process.env.GMAIL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in the repository-root .env first.");
  }

  const state = randomBytes(32).toString("base64url");
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", scope);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);

  const code = await waitForAuthorizationCode(authUrl, state);
  const refreshToken = await exchangeCodeForRefreshToken(code, clientId, clientSecret);
  console.log("\nAutorisation terminée. Ajoute cette variable dans Render, sans la commiter ni la partager :\n");
  console.log(`GMAIL_REFRESH_TOKEN=${refreshToken}`);
}

main().catch((error: unknown) => {
  console.error("Configuration OAuth Gmail impossible:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
