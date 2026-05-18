import { describe, expect, it } from "vitest";
import {
  createRunDetailRoute,
  createRunsRoute,
} from "@/src/server/api/runs-route";
import { InMemoryRunStore } from "@/src/server/runs/in-memory-run-store";

async function seedStore() {
  const runStore = new InMemoryRunStore();
  await runStore.createRun({
    runId: "run_1",
    runKey: "daily-digest:2026-05-17",
    trigger: "manual",
    createdAt: "2026-05-17T01:00:00.000Z",
    message: "Accepted",
  });
  await runStore.appendEvent({
    eventId: "evt_1",
    runId: "run_1",
    type: "run.accepted",
    stage: "route",
    status: "info",
    message: "Accepted",
    createdAt: "2026-05-17T01:00:00.000Z",
  });

  return runStore;
}

describe("runs route", () => {
  it("lists recent runs", async () => {
    const runStore = await seedStore();
    const handler = createRunsRoute({ runStore });

    const response = await handler(new Request("https://example.com/api/runs"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      runs: [
        {
          runId: "run_1",
          runKey: "daily-digest:2026-05-17",
          status: "accepted",
        },
      ],
    });
  });

  it("returns run detail with events", async () => {
    const runStore = await seedStore();
    const handler = createRunDetailRoute({ runStore });

    const response = await handler(new Request("https://example.com/api/runs/run_1"), {
      params: Promise.resolve({ runId: "run_1" }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.run.runId).toBe("run_1");
    expect(body.events).toHaveLength(1);
  });

  it("returns 404 for unknown run", async () => {
    const runStore = await seedStore();
    const handler = createRunDetailRoute({ runStore });

    const response = await handler(new Request("https://example.com/api/runs/missing"), {
      params: Promise.resolve({ runId: "missing" }),
    });

    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Run not found",
    });
    expect(response.status).toBe(404);
  });
});
