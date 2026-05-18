import { describe, expect, it, vi } from "vitest";
import { createDailyDigestRoute } from "@/src/server/api/daily-digest-route";
import type { Env } from "@/src/server/config/env";
import type {
  RunDailyDigestInput,
  RunDailyDigestResult,
} from "@/src/server/digest/run-daily-digest";
import { InMemoryRunStore } from "@/src/server/runs/in-memory-run-store";

const env: Env = {
  anthropicApiKey: "anthropic-key",
  anthropicModel: "claude-sonnet-4-20250514",
  resendApiKey: "resend-key",
  cronSecret: "secret",
  llmProvider: "mock",
  dryRun: false,
  email: {
    provider: "resend",
    from: "AI Digest <digest@example.com>",
    to: "me@example.com",
  },
};

describe("daily digest cron route", () => {
  it("returns 401 when authorization is missing", async () => {
    const runDailyDigest = vi.fn<[], Promise<RunDailyDigestResult>>();
    const handler = createDailyDigestRoute({
      getEnv: () => env,
      runDailyDigest: runDailyDigest as unknown as (
        input: RunDailyDigestInput,
      ) => Promise<RunDailyDigestResult>,
    });

    const response = await handler(new Request("https://example.com/api/cron/daily-digest"));

    expect(response.status).toBe(401);
    expect(runDailyDigest).not.toHaveBeenCalled();
  });

  it("accepts a valid request and schedules workflow after the response", async () => {
    const workflowInput = {} as RunDailyDigestInput;
    const result: RunDailyDigestResult = {
      ok: true,
      selectedArticles: 1,
      selectedRepositories: 1,
      notifications: [{ channel: "email", status: "sent", id: "email-id" }],
      errors: [],
    };
    const runStore = new InMemoryRunStore();
    const scheduledTasks: Array<() => Promise<void>> = [];
    const runDailyDigest = vi.fn(async () => result);
    const handler = createDailyDigestRoute({
      getEnv: () => env,
      runDailyDigest,
      createWorkflowInput: () => workflowInput,
      runStore,
      scheduleAfter: (task) => {
        scheduledTasks.push(task);
      },
    });

    const response = await handler(
      new Request("https://example.com/api/cron/daily-digest?runKey=test-run", {
        headers: {
          Authorization: "Bearer secret",
        },
      }),
    );

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "accepted",
      runKey: "test-run",
      duplicate: false,
      message: "Daily digest job accepted. Processing will continue in the background.",
    });
    expect(response.status).toBe(202);
    expect(runDailyDigest).not.toHaveBeenCalled();
    expect(scheduledTasks).toHaveLength(1);

    await scheduledTasks[0]?.();

    expect(runDailyDigest).toHaveBeenCalledWith(
      expect.objectContaining({
        ...workflowInput,
        runId: expect.any(String),
        runStore,
      }),
    );
  });

  it("returns an existing run for duplicate runKey without scheduling twice", async () => {
    const runStore = new InMemoryRunStore();
    const scheduledTasks: Array<() => Promise<void>> = [];
    const runDailyDigest = vi.fn(async () => ({
      ok: true,
      selectedArticles: 1,
      selectedRepositories: 1,
      notifications: [],
      errors: [],
    }));
    const handler = createDailyDigestRoute({
      getEnv: () => env,
      runDailyDigest,
      createWorkflowInput: () => ({} as RunDailyDigestInput),
      runStore,
      scheduleAfter: (task) => {
        scheduledTasks.push(task);
      },
    });
    const request = new Request(
      "https://example.com/api/cron/daily-digest?runKey=duplicate-run",
      {
        headers: { Authorization: "Bearer secret" },
      },
    );

    const firstResponse = await handler(request);
    const firstBody = await firstResponse.json();
    const secondResponse = await handler(
      new Request("https://example.com/api/cron/daily-digest?runKey=duplicate-run", {
        headers: { Authorization: "Bearer secret" },
      }),
    );

    await expect(secondResponse.json()).resolves.toMatchObject({
      ok: true,
      runId: firstBody.runId,
      runKey: "duplicate-run",
      duplicate: true,
      message: "Daily digest job already exists for this runKey.",
    });
    expect(firstResponse.status).toBe(202);
    expect(secondResponse.status).toBe(200);
    expect(scheduledTasks).toHaveLength(1);
  });

  it("returns readable JSON when configuration is invalid", async () => {
    const handler = createDailyDigestRoute({
      getEnv: () => {
        throw new Error("Invalid environment configuration: LLM_API_KEY");
      },
      runDailyDigest: vi.fn(),
    });

    const response = await handler(
      new Request("https://example.com/api/cron/daily-digest", {
        headers: {
          Authorization: "Bearer secret",
        },
      }),
    );

    await expect(response.json()).resolves.toEqual({
      ok: false,
      error: "Invalid environment configuration: LLM_API_KEY",
    });
    expect(response.status).toBe(500);
  });
});
