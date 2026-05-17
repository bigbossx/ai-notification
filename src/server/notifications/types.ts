export type NotificationChannel = "email" | "slack" | "wechat";

export type NotificationMessage = {
  subject: string;
  html: string;
  text: string;
};

export type NotificationResult = {
  channel: NotificationChannel;
  status: "sent" | "unsupported" | "failed";
  id?: string;
  error?: string;
};

export interface Notifier {
  send(message: NotificationMessage): Promise<NotificationResult>;
}
