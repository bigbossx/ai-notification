import type {
  NotificationMessage,
  NotificationResult,
  Notifier,
} from "@/src/server/notifications/types";

export class DryRunEmailNotifier implements Notifier {
  async send(_message: NotificationMessage): Promise<NotificationResult> {
    return {
      channel: "email",
      status: "sent",
      id: "dry-run",
    };
  }
}
