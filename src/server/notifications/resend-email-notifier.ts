import { Resend } from "resend";
import type {
  NotificationMessage,
  NotificationResult,
  Notifier,
} from "@/src/server/notifications/types";

type ResendEmailNotifierInput = {
  apiKey: string;
  from: string;
  to: string;
};

export class ResendEmailNotifier implements Notifier {
  private readonly resend: Resend;
  private readonly from: string;
  private readonly to: string;

  constructor({ apiKey, from, to }: ResendEmailNotifierInput) {
    this.resend = new Resend(apiKey);
    this.from = from;
    this.to = to;
  }

  async send(message: NotificationMessage): Promise<NotificationResult> {
    try {
      const result = await this.resend.emails.send({
        from: this.from,
        to: this.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });

      return {
        channel: "email",
        status: "sent",
        id: result.data?.id,
      };
    } catch (error) {
      return {
        channel: "email",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown email error",
      };
    }
  }
}
