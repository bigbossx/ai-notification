import { selectDigestItems } from "@/src/server/digest/select-items";
import type { DailyDigestSummary, LlmProvider } from "@/src/server/llm/types";
import type { Notifier, NotificationResult } from "@/src/server/notifications/types";
import type { RunError, RunEvent, RunStore, RunSummary } from "@/src/server/runs/types";
import type {
  ArticleCandidate,
  RepositoryCandidate,
} from "@/src/server/sources/types";
import {
  renderDailyDigestEmail,
  type RenderedEmail,
} from "@/src/server/templates/daily-digest-email";

const MIN_SELECTED_ITEMS = 2;

export type RunDailyDigestInput = {
  articleCollectors: Array<() => Promise<ArticleCandidate[]>>;
  repositoryCollectors: Array<() => Promise<RepositoryCandidate[]>>;
  llmProvider: LlmProvider;
  notifiers: Notifier[];
  runId?: string;
  runStore?: RunStore;
};

export type RunDailyDigestResult = {
  ok: boolean;
  selectedArticles: number;
  selectedRepositories: number;
  notifications: NotificationResult[];
  errors: RunError[];
  digest?: DailyDigestSummary;
};

export async function runDailyDigest(
  input: RunDailyDigestInput,
): Promise<RunDailyDigestResult> {
  const errors: RunError[] = [];
  await markRunning(input);
  await appendEvent(input, "run.started", "workflow", "info", "Daily digest workflow started.");

  const articles = await collectAll(
    input.articleCollectors,
    "article",
    input,
    errors,
  );
  const repositories = await collectAll(
    input.repositoryCollectors,
    "repository",
    input,
    errors,
  );
  const selected = selectDigestItems({ articles, repositories });
  const selectedCount = selected.articles.length + selected.repositories.length;

  if (selectedCount < MIN_SELECTED_ITEMS) {
    const result: RunDailyDigestResult = {
      ok: false,
      selectedArticles: selected.articles.length,
      selectedRepositories: selected.repositories.length,
      notifications: [],
      errors: [
        ...errors,
        {
          stage: "sources",
          message: `Not enough content to send digest: selected ${selectedCount} items`,
          hint: "Check source availability or broaden source filters.",
        },
      ],
    };

    await appendEvent(input, "run.failed", "workflow", "error", result.errors.at(-1)?.message ?? "Daily digest failed.");
    await markFailed(input, result, "Daily digest failed before notification.");

    return result;
  }

  let summary;
  try {
    await appendEvent(input, "llm.started", "llm", "info", "Generating digest summary.");
    summary = await input.llmProvider.summarizeDailyDigest(selected);
    await appendEvent(input, "llm.succeeded", "llm", "success", "Digest summary generated.");
  } catch (error) {
    const runError = createRunError("llm", error, "Check LLM provider, API key, base URL, and model.");
    const result: RunDailyDigestResult = {
      ok: false,
      selectedArticles: selected.articles.length,
      selectedRepositories: selected.repositories.length,
      notifications: [],
      errors: [...errors, runError],
    };

    await appendEvent(input, "llm.failed", "llm", "error", runError.message);
    await markFailed(input, result, "Daily digest failed during summary generation.");

    return result;
  }

  await appendEvent(input, "render.started", "render", "info", "Rendering digest email.");
  const message = renderDailyDigestEmail(summary);
  await appendEvent(input, "render.succeeded", "render", "success", "Digest email rendered.");
  const notifications = await sendNotifications(input.notifiers, message, errors, input);
  const ok = notifications.every((notification) => notification.status !== "failed");
  const result: RunDailyDigestResult = {
    ok,
    selectedArticles: selected.articles.length,
    selectedRepositories: selected.repositories.length,
    notifications,
    errors,
    digest: summary,
  };

  if (ok && errors.length === 0) {
    await appendEvent(input, "run.succeeded", "workflow", "success", "Daily digest completed successfully.");
    await markSucceeded(input, result, "Daily digest completed successfully.");
  } else if (ok) {
    await appendEvent(input, "run.partial_succeeded", "workflow", "warning", "Daily digest completed with warnings.");
    await markPartialSucceeded(input, result, "Daily digest completed with warnings.");
  } else {
    await appendEvent(input, "run.failed", "workflow", "error", "Daily digest failed during notification delivery.");
    await markFailed(input, result, "Daily digest failed during notification delivery.");
  }

  return result;
}

async function collectAll<T>(
  collectors: Array<() => Promise<T[]>>,
  label: "article" | "repository",
  input: RunDailyDigestInput,
  errors: RunError[],
): Promise<T[]> {
  const items: T[] = [];

  for (const [index, collector] of collectors.entries()) {
    await appendEvent(input, "source.started", "sources", "info", `Collecting ${label} source ${index + 1}.`);
    try {
      const collected = await collector();
      items.push(...collected);
      await appendEvent(
        input,
        "source.succeeded",
        "sources",
        "success",
        `Collected ${collected.length} ${label} items from source ${index + 1}.`,
        { count: collected.length, sourceIndex: index },
      );
    } catch (error) {
      const runError = createRunError("sources", error, "Check source API availability and network access.");
      errors.push(runError);
      await appendEvent(input, "source.failed", "sources", "warning", runError.message, {
        sourceIndex: index,
      });
    }
  }

  return items;
}

async function sendNotifications(
  inputNotifiers: Notifier[],
  message: RenderedEmail,
  errors: RunError[],
  input?: RunDailyDigestInput,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  for (const [index, notifier] of inputNotifiers.entries()) {
    await appendEvent(input, "notify.started", "notify", "info", `Sending notification ${index + 1}.`);
    const result = await notifier.send(message);
    if (result.status === "failed" && result.error) {
      errors.push({
        stage: "notify",
        message: result.error,
        hint: "Check email provider credentials, network access, and recipient settings.",
      });
      await appendEvent(input, "notify.failed", "notify", "error", result.error, {
        channel: result.channel,
      });
    } else {
      await appendEvent(input, "notify.succeeded", "notify", "success", `Notification ${result.status}.`, {
        channel: result.channel,
        status: result.status,
        id: result.id,
      });
    }
    results.push(result);
  }

  return results;
}

async function appendEvent(
  input: RunDailyDigestInput | undefined,
  type: RunEvent["type"],
  stage: RunEvent["stage"],
  status: RunEvent["status"],
  message: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  if (!input?.runId || !input.runStore) {
    return;
  }

  await input.runStore.appendEvent({
    eventId: `evt_${crypto.randomUUID()}`,
    runId: input.runId,
    type,
    stage,
    status,
    message,
    metadata,
    createdAt: new Date().toISOString(),
  });
}

async function markRunning(input: RunDailyDigestInput): Promise<void> {
  if (input.runId && input.runStore) {
    await input.runStore.markRunning(input.runId);
  }
}

async function markSucceeded(
  input: RunDailyDigestInput,
  result: RunDailyDigestResult,
  message: string,
): Promise<void> {
  if (input.runId && input.runStore) {
    await input.runStore.markSucceeded(input.runId, {
      message,
      errors: result.errors,
      summary: createRunSummary(result),
    });
  }
}

async function markPartialSucceeded(
  input: RunDailyDigestInput,
  result: RunDailyDigestResult,
  message: string,
): Promise<void> {
  if (input.runId && input.runStore) {
    await input.runStore.markPartialSucceeded(input.runId, {
      message,
      errors: result.errors,
      summary: createRunSummary(result),
    });
  }
}

async function markFailed(
  input: RunDailyDigestInput,
  result: RunDailyDigestResult,
  message: string,
): Promise<void> {
  if (input.runId && input.runStore) {
    await input.runStore.markFailed(input.runId, {
      message,
      errors: result.errors,
      summary: createRunSummary(result),
    });
  }
}

function createRunSummary(result: RunDailyDigestResult): RunSummary {
  const firstNotification = result.notifications[0];
  let notificationStatus: RunSummary["notificationStatus"] = "none";

  if (firstNotification?.id === "dry-run") {
    notificationStatus = "dry_run";
  } else if (firstNotification?.status) {
    notificationStatus = firstNotification.status;
  }

  return {
    selectedArticles: result.selectedArticles,
    selectedRepositories: result.selectedRepositories,
    notificationStatus,
    digest: result.digest,
    llmUsage: result.digest?.usage,
  };
}

function createRunError(
  stage: RunError["stage"],
  error: unknown,
  hint?: string,
): RunError {
  return {
    stage,
    message: error instanceof Error ? error.message : "Unknown error",
    hint,
  };
}
