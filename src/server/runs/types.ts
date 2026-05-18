import type { DailyDigestSummary, LlmUsage } from "@/src/server/llm/types";

export type RunStatus =
  | "accepted"
  | "running"
  | "success"
  | "partial_success"
  | "failed";

export type RunTrigger = "cron" | "manual";

export type RunStage =
  | "route"
  | "sources"
  | "llm"
  | "render"
  | "notify"
  | "workflow"
  | "unknown";

export type RunError = {
  stage: RunStage;
  message: string;
  hint?: string;
};

export type RunSummary = {
  selectedArticles: number;
  selectedRepositories: number;
  notificationStatus: "sent" | "failed" | "unsupported" | "dry_run" | "none";
  digest?: DailyDigestSummary;
  llmUsage?: LlmUsage;
};

export type RunRecord = {
  runId: string;
  runKey: string;
  status: RunStatus;
  trigger: RunTrigger;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  message: string;
  summary?: RunSummary;
  errors: RunError[];
};

export type RunEventType =
  | "run.accepted"
  | "run.started"
  | "source.started"
  | "source.succeeded"
  | "source.failed"
  | "llm.started"
  | "llm.succeeded"
  | "llm.failed"
  | "render.started"
  | "render.succeeded"
  | "notify.started"
  | "notify.succeeded"
  | "notify.failed"
  | "run.succeeded"
  | "run.partial_succeeded"
  | "run.failed";

export type RunEvent = {
  eventId: string;
  runId: string;
  type: RunEventType;
  stage: RunStage;
  status: "info" | "success" | "warning" | "error";
  message: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type CreateRunInput = {
  runId: string;
  runKey: string;
  trigger: RunTrigger;
  createdAt: string;
  message: string;
};

export type FinishRunInput = {
  summary?: RunSummary;
  errors: RunError[];
  message: string;
  finishedAt?: string;
};

export type RunWithEvents = {
  run: RunRecord;
  events: RunEvent[];
};

export interface RunStore {
  createRun(input: CreateRunInput): Promise<RunRecord>;
  markRunning(runId: string, startedAt?: string): Promise<void>;
  appendEvent(event: RunEvent): Promise<void>;
  markSucceeded(runId: string, input: FinishRunInput): Promise<void>;
  markPartialSucceeded(runId: string, input: FinishRunInput): Promise<void>;
  markFailed(runId: string, input: FinishRunInput): Promise<void>;
  findByRunKey(runKey: string): Promise<RunRecord | null>;
  getRun(runId: string): Promise<RunWithEvents | null>;
  listRecentRuns(limit: number): Promise<RunRecord[]>;
}
