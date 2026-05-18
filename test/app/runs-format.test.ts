import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatLlmUsage,
  formatNotificationStatus,
  formatRunSummary,
  formatSignalCount,
  formatTokenCount,
  getRunStatusLabel,
  getRunStatusTone,
} from "@/src/app/runs/format";
import type { RunRecord } from "@/src/app/runs/types";

describe("run dashboard format helpers", () => {
  it("maps run status to labels and tones", () => {
    expect(getRunStatusLabel("partial_success")).toBe("Partial");
    expect(getRunStatusTone("success")).toBe("success");
    expect(getRunStatusTone("failed")).toBe("error");
  });

  it("formats duration", () => {
    expect(formatDuration()).toBe("-");
    expect(formatDuration(850)).toBe("850ms");
    expect(formatDuration(1450)).toBe("1.4s");
  });

  it("formats run summary", () => {
    const run: RunRecord = {
      runId: "run_1",
      runKey: "daily-digest:2026-05-18",
      status: "success",
      trigger: "cron",
      createdAt: "2026-05-18T01:00:00.000Z",
      message: "Done",
      errors: [],
      summary: {
        selectedArticles: 3,
        selectedRepositories: 3,
        notificationStatus: "sent",
        llmUsage: {
          inputTokens: 1200,
          outputTokens: 450,
          totalTokens: 1650,
        },
      },
    };

    expect(formatRunSummary(run)).toBe("3 articles · 3 repos · sent");
    expect(formatSignalCount(run)).toBe("6 signals");
    expect(formatNotificationStatus(run)).toBe("sent");
    expect(formatTokenCount(1200)).toBe("1,200");
    expect(formatLlmUsage(run)).toBe("input 1,200 · output 450 · total 1,650");
  });
});
