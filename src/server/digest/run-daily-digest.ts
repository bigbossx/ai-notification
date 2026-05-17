import { selectDigestItems } from "@/src/server/digest/select-items";
import type { LlmProvider } from "@/src/server/llm/types";
import type { Notifier, NotificationResult } from "@/src/server/notifications/types";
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
};

export type RunDailyDigestResult = {
  ok: boolean;
  selectedArticles: number;
  selectedRepositories: number;
  notifications: NotificationResult[];
  errors: string[];
};

export async function runDailyDigest(
  input: RunDailyDigestInput,
): Promise<RunDailyDigestResult> {
  const errors: string[] = [];
  const articles = await collectAll(input.articleCollectors, errors);
  const repositories = await collectAll(input.repositoryCollectors, errors);
  const selected = selectDigestItems({ articles, repositories });
  const selectedCount = selected.articles.length + selected.repositories.length;

  if (selectedCount < MIN_SELECTED_ITEMS) {
    return {
      ok: false,
      selectedArticles: selected.articles.length,
      selectedRepositories: selected.repositories.length,
      notifications: [],
      errors: [
        ...errors,
        `Not enough content to send digest: selected ${selectedCount} items`,
      ],
    };
  }

  const summary = await input.llmProvider.summarizeDailyDigest(selected);
  const message = renderDailyDigestEmail(summary);
  const notifications = await sendNotifications(input.notifiers, message, errors);

  return {
    ok: notifications.every((notification) => notification.status !== "failed"),
    selectedArticles: selected.articles.length,
    selectedRepositories: selected.repositories.length,
    notifications,
    errors,
  };
}

async function collectAll<T>(
  collectors: Array<() => Promise<T[]>>,
  errors: string[],
): Promise<T[]> {
  const items: T[] = [];

  for (const collector of collectors) {
    try {
      items.push(...(await collector()));
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Unknown source error");
    }
  }

  return items;
}

async function sendNotifications(
  notifiers: Notifier[],
  message: RenderedEmail,
  errors: string[],
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  for (const notifier of notifiers) {
    const result = await notifier.send(message);
    if (result.status === "failed" && result.error) {
      errors.push(result.error);
    }
    results.push(result);
  }

  return results;
}
