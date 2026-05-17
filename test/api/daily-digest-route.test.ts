import { describe, expect, it, vi } from "vitest";
import { createDailyDigestRoute } from "@/src/server/api/daily-digest-route";
import type { Env } from "@/src/server/config/env";
import type {
  RunDailyDigestInput,
  RunDailyDigestResult,
} from "@/src/server/digest/run-daily-digest";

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

  it("calls workflow when authorization is valid", async () => {
    const workflowInput = {} as RunDailyDigestInput;
    const result: RunDailyDigestResult = {
      ok: true,
      selectedArticles: 1,
      selectedRepositories: 1,
      notifications: [{ channel: "email", status: "sent", id: "email-id" }],
      errors: [],
    };
    const runDailyDigest = vi.fn(async () => result);
    const handler = createDailyDigestRoute({
      getEnv: () => env,
      runDailyDigest,
      createWorkflowInput: () => workflowInput,
    });

    const response = await handler(
      new Request("https://example.com/api/cron/daily-digest", {
        headers: {
          Authorization: "Bearer secret",
        },
      }),
    );

    await expect(response.json()).resolves.toEqual(result);
    expect(response.status).toBe(200);
    expect(runDailyDigest).toHaveBeenCalledWith(workflowInput);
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
