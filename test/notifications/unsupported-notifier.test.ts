import { describe, expect, it } from "vitest";
import { UnsupportedNotifier } from "@/src/server/notifications/unsupported-notifier";

describe("UnsupportedNotifier", () => {
  it("reports unsupported notification channels", async () => {
    const notifier = new UnsupportedNotifier("slack");

    await expect(
      notifier.send({
        subject: "subject",
        html: "<p>html</p>",
        text: "text",
      }),
    ).resolves.toEqual({
      channel: "slack",
      status: "unsupported",
    });
  });
});
