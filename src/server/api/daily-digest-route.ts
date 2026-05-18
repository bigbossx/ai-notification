import { after } from "next/server";
import { NextResponse } from "next/server";
import { getEnv, type Env } from "@/src/server/config/env";
import {
  runDailyDigest,
  type RunDailyDigestInput,
  type RunDailyDigestResult,
} from "@/src/server/digest/run-daily-digest";
import { createProvider } from "@/src/server/llm/create-provider";
import { DryRunEmailNotifier } from "@/src/server/notifications/dry-run-email-notifier";
import { ResendEmailNotifier } from "@/src/server/notifications/resend-email-notifier";
import { SmtpEmailNotifier } from "@/src/server/notifications/smtp-email-notifier";
import type { Notifier } from "@/src/server/notifications/types";
import { createRunContext } from "@/src/server/runs/create-run-context";
import { getRunStore } from "@/src/server/runs/run-store-singleton";
import type { RunStore } from "@/src/server/runs/types";
import { getDevToArticles } from "@/src/server/sources/dev-to";
import { getGithubRepositories } from "@/src/server/sources/github";
import { getHackerNewsArticles } from "@/src/server/sources/hacker-news";
import { fetchJson } from "@/src/server/utils/http";

type DailyDigestRouteDependencies = {
  getEnv: () => Env;
  runDailyDigest: (input: RunDailyDigestInput) => Promise<RunDailyDigestResult>;
  createWorkflowInput?: (env: Env) => RunDailyDigestInput;
  runStore?: RunStore;
  scheduleAfter?: (task: () => Promise<void>) => void;
};

export function createDailyDigestRoute({
  getEnv,
  runDailyDigest,
  createWorkflowInput = createProductionWorkflowInput,
  runStore = getRunStore(),
  scheduleAfter = after,
}: DailyDigestRouteDependencies) {
  return async function handleDailyDigest(request: Request) {
    try {
      const env = getEnv();
      const authorization = request.headers.get("authorization");

      if (authorization !== `Bearer ${env.cronSecret}`) {
        return NextResponse.json(
          { ok: false, error: "Unauthorized" },
          { status: 401 },
        );
      }

      const url = new URL(request.url);
      const runKey = url.searchParams.get("runKey") ?? undefined;
      const trigger = url.searchParams.get("trigger") === "manual" ? "manual" : "cron";
      const context = createRunContext({ runKey, trigger });
      const run = await runStore.createRun({
        ...context,
        message:
          "Daily digest job accepted. Processing will continue in the background.",
      });
      const existingRun = run.runId !== context.runId;

      if (!existingRun) {
        await runStore.appendEvent({
          eventId: `evt_${crypto.randomUUID()}`,
          runId: run.runId,
          type: "run.accepted",
          stage: "route",
          status: "info",
          message: "Daily digest job accepted.",
          createdAt: new Date().toISOString(),
        });
        scheduleAfter(async () => {
          await runDailyDigest({
            ...createWorkflowInput(env),
            runId: run.runId,
            runStore,
          });
        });
      }

      return NextResponse.json(
        {
          ok: true,
          status: run.status,
          runId: run.runId,
          runKey: run.runKey,
          duplicate: existingRun,
          message: existingRun
            ? "Daily digest job already exists for this runKey."
            : "Daily digest job accepted. Processing will continue in the background.",
          links: {
            run: `/api/runs/${run.runId}`,
          },
        },
        { status: existingRun ? 200 : 202 },
      );
    } catch (error) {
      return NextResponse.json(
        {
          ok: false,
          error: error instanceof Error ? error.message : "Unknown cron error",
        },
        { status: 500 },
      );
    }
  };
}

function createProductionWorkflowInput(env: Env): RunDailyDigestInput {
  return {
    articleCollectors: [
      () => getHackerNewsArticles({ fetchJson }),
      () => getDevToArticles({ fetchJson }),
    ],
    repositoryCollectors: [
      () =>
        getGithubRepositories({
          fetchJson,
          githubToken: env.githubToken,
        }),
    ],
    llmProvider: createProvider(env),
    notifiers: [createEmailNotifier(env)],
  };
}

function createEmailNotifier(env: Env): Notifier {
  if (env.dryRun) {
    return new DryRunEmailNotifier();
  }

  if (env.email.provider === "smtp") {
    if (!env.smtp) {
      throw new Error("SMTP configuration is missing");
    }

    return new SmtpEmailNotifier({
      smtp: env.smtp,
      from: env.email.from,
      to: env.email.to,
    });
  }

  if (!env.resendApiKey) {
    throw new Error("Resend API key is missing");
  }

  return new ResendEmailNotifier({
    apiKey: env.resendApiKey,
    from: env.email.from,
    to: env.email.to,
  });
}

export const dailyDigestRoute = createDailyDigestRoute({
  getEnv,
  runDailyDigest,
});
