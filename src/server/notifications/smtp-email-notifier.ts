import nodemailer from "nodemailer";
import type {
  NotificationMessage,
  NotificationResult,
  Notifier,
} from "@/src/server/notifications/types";

type SmtpEmailNotifierInput = {
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
  };
  from: string;
  to: string;
};

export class SmtpEmailNotifier implements Notifier {
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;
  private readonly to: string;

  constructor({ smtp, from, to }: SmtpEmailNotifierInput) {
    this.transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
    this.from = from;
    this.to = to;
  }

  async send(message: NotificationMessage): Promise<NotificationResult> {
    try {
      const result = await this.transporter.sendMail({
        from: this.from,
        to: this.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });

      return {
        channel: "email",
        status: "sent",
        id: result.messageId,
      };
    } catch (error) {
      return {
        channel: "email",
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown SMTP error",
      };
    }
  }
}
