import { describe, expect, it } from "vitest";
import { SmtpEmailNotifier } from "@/src/server/notifications/smtp-email-notifier";

describe("SmtpEmailNotifier", () => {
  it("can be constructed with SMTP settings", () => {
    const notifier = new SmtpEmailNotifier({
      smtp: {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        user: "me@gmail.com",
        pass: "app-password",
      },
      from: "AI Digest <me@gmail.com>",
      to: "me@example.com",
    });

    expect(notifier).toBeInstanceOf(SmtpEmailNotifier);
  });
});
