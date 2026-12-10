import { describe, expect, it, vi } from "vitest";
import { buildFormInvitation, buildFormResponseUrl, createGmailEmailSender } from "./email";

describe("invitations par e-mail", () => {
  it("crée un lien vers le formulaire ciblé dans l'espace artisan", () => {
    expect(buildFormResponseUrl("form-123", "https://fierelink.example")).toBe("https://fierelink.example/?form=form-123#pro");
    expect(buildFormResponseUrl("form-123", "javascript:alert(1)")).toBeUndefined();
    const before = { pub: process.env.PUBLIC_APP_URL, render: process.env.RENDER_EXTERNAL_URL };
    delete process.env.PUBLIC_APP_URL;
    process.env.RENDER_EXTERNAL_URL = "https://fierelink-demo.onrender.com";
    expect(buildFormResponseUrl("form-123")).toBe("https://fierelink-demo.onrender.com/?form=form-123#pro");
    if (before.pub === undefined) delete process.env.PUBLIC_APP_URL; else process.env.PUBLIC_APP_URL = before.pub;
    if (before.render === undefined) delete process.env.RENDER_EXTERNAL_URL; else process.env.RENDER_EXTERNAL_URL = before.render;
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

  it("envoie par Gmail SMTP et signale les erreurs du fournisseur", async () => {
    const sendMail = vi.fn(async (_message: { from: string; to: string; subject: string; text: string }) => undefined);
    const sender = createGmailEmailSender({ user: "sender@gmail.com", appPassword: "abcd efgh", sendMail });
    expect(sender.ready).toBe(true);
    await sender.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." });
    expect(sendMail).toHaveBeenCalledWith({
      from: "sender@gmail.com",
      to: "lisa@example.com",
      subject: "Participation",
      text: "Répondre.",
    });

    const failed = createGmailEmailSender({
      user: "sender@gmail.com",
      appPassword: "app-password",
      sendMail: async () => { throw new Error("smtp_rejected"); },
    });
    await expect(failed.send({ to: "lisa@example.com", subject: "Participation", text: "Répondre." }))
      .rejects.toThrow("smtp_rejected");
  });
});
