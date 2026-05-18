export type RunStatus =
  | "accepted"
  | "running"
  | "success"
  | "partial_success"
  | "failed";

export type DigestSummaryItem = {
  title: string;
  url: string;
  source: string;
  summary: string;
  whyItMatters: string;
  howItWorks?: string;
};

export type DailyDigestSummary = {
  title: string;
  date: string;
  articles: DigestSummaryItem[];
  repositories: DigestSummaryItem[];
  usage?: LlmUsage;
};

export type LlmUsage = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export type RunRecord = {
  runId: string;
  runKey: string;
  status: RunStatus;
  trigger: "cron" | "manual";
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  message: string;
  summary?: {
    selectedArticles: number;
    selectedRepositories: number;
    notificationStatus: "sent" | "failed" | "unsupported" | "dry_run" | "none";
    digest?: DailyDigestSummary;
    llmUsage?: LlmUsage;
  };
  errors: Array<{
    stage: string;
    message: string;
    hint?: string;
  }>;
};

export type RunEvent = {
  eventId: string;
  runId: string;
  type: string;
  stage: string;
  status: "info" | "success" | "warning" | "error";
  message: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type RunDetail = {
  run: RunRecord;
  events: RunEvent[];
};
