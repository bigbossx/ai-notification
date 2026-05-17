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
import { getDevToArticles } from "@/src/server/sources/dev-to";
import { getGithubRepositories } from "@/src/server/sources/github";
import { getHackerNewsArticles } from "@/src/server/sources/hacker-news";
import { fetchJson } from "@/src/server/utils/http";

type DailyDigestRouteDependencies = {
  getEnv: () => Env;
  runDailyDigest: (input: RunDailyDigestInput) => Promise<RunDailyDigestResult>;
  createWorkflowInput?: (env: Env) => RunDailyDigestInput;
};

export function createDailyDigestRoute({
  getEnv,
  runDailyDigest,
  createWorkflowInput = createProductionWorkflowInput,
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

      const result = await runDailyDigest(createWorkflowInput(env));
      const status = result.ok ? 200 : 500;

      return NextResponse.json(result, { status });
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
    notifiers: [
      env.dryRun
        ? new DryRunEmailNotifier()
        : new ResendEmailNotifier({
        apiKey: env.resendApiKey,
        from: env.email.from,
        to: env.email.to,
          }),
    ],
  };
}

export const dailyDigestRoute = createDailyDigestRoute({
  getEnv,
  runDailyDigest,
});
