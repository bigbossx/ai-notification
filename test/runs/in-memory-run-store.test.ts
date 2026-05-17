import { describe, expect, it } from "vitest";
import { createRunContext } from "@/src/server/runs/create-run-context";
import { InMemoryRunStore } from "@/src/server/runs/in-memory-run-store";

describe("InMemoryRunStore", () => {
  it("creates and finds runs by runKey", async () => {
    const store = new InMemoryRunStore();
    const context = createRunContext({
      now: new Date("2026-05-17T01:00:00Z"),
      trigger: "cron",
    });

    const run = await store.createRun({
      ...context,
      message: "Accepted",
    });

    expect(run.runKey).toBe("daily-digest:2026-05-17");
    await expect(store.findByRunKey(run.runKey)).resolves.toEqual(run);
  });

  it("keeps the first run for a duplicate runKey", async () => {
    const store = new InMemoryRunStore();
    const first = await store.createRun({
      runId: "run_1",
      runKey: "daily-digest:2026-05-17",
      trigger: "manual",
      createdAt: "2026-05-17T01:00:00.000Z",
      message: "Accepted",
    });
    const duplicate = await store.createRun({
      runId: "run_2",
      runKey: "daily-digest:2026-05-17",
      trigger: "manual",
      createdAt: "2026-05-17T01:01:00.000Z",
      message: "Accepted",
    });

    expect(duplicate).toEqual(first);
    await expect(store.listRecentRuns(10)).resolves.toHaveLength(1);
  });

  it("records events and marks a run as succeeded", async () => {
    const store = new InMemoryRunStore();
    const run = await store.createRun({
      runId: "run_1",
      runKey: "manual",
      trigger: "manual",
      createdAt: "2026-05-17T01:00:00.000Z",
      message: "Accepted",
    });

    await store.markRunning(run.runId, "2026-05-17T01:00:01.000Z");
    await store.appendEvent({
      eventId: "evt_1",
      runId: run.runId,
      type: "run.started",
      stage: "workflow",
      status: "info",
      message: "Started",
      createdAt: "2026-05-17T01:00:01.000Z",
    });
    await store.markSucceeded(run.runId, {
      finishedAt: "2026-05-17T01:00:03.000Z",
      message: "Succeeded",
      errors: [],
      summary: {
        selectedArticles: 3,
        selectedRepositories: 3,
        notificationStatus: "sent",
      },
    });

    const stored = await store.getRun(run.runId);

    expect(stored?.run.status).toBe("success");
    expect(stored?.run.durationMs).toBe(2000);
    expect(stored?.events).toHaveLength(1);
  });

  it("marks a run as failed with structured errors", async () => {
    const store = new InMemoryRunStore();
    const run = await store.createRun({
      runId: "run_1",
      runKey: "manual",
      trigger: "manual",
      createdAt: "2026-05-17T01:00:00.000Z",
      message: "Accepted",
    });

    await store.markFailed(run.runId, {
      message: "Failed",
      errors: [
        {
          stage: "notify",
          message: "SMTP timeout",
          hint: "Check SMTP settings.",
        },
      ],
      finishedAt: "2026-05-17T01:00:02.000Z",
    });

    const stored = await store.getRun(run.runId);

    expect(stored?.run.status).toBe("failed");
    expect(stored?.run.errors[0]?.stage).toBe("notify");
  });
});
