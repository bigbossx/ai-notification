import type {
  NotificationChannel,
  NotificationMessage,
  NotificationResult,
  Notifier,
} from "@/src/server/notifications/types";

export class UnsupportedNotifier implements Notifier {
  constructor(private readonly channel: Exclude<NotificationChannel, "email">) {}

  async send(_message: NotificationMessage): Promise<NotificationResult> {
    return {
      channel: this.channel,
      status: "unsupported",
    };
  }
}
