import type { RunEvent, RunRecord, RunStatus } from "@/src/app/runs/types";

export type Tone = "neutral" | "success" | "warning" | "error";

const statusLabels: Record<RunStatus, string> = {
  accepted: "Accepted",
  running: "Running",
  success: "Success",
  partial_success: "Partial",
  failed: "Failed",
};

const statusTones: Record<RunStatus, Tone> = {
  accepted: "neutral",
  running: "neutral",
  success: "success",
  partial_success: "warning",
  failed: "error",
};

export function getRunStatusLabel(status: RunStatus): string {
  return statusLabels[status];
}

export function getRunStatusTone(status: RunStatus): Tone {
  return statusTones[status];
}

export function getEventTone(event: RunEvent): Tone {
  if (event.status === "success") {
    return "success";
  }

  if (event.status === "warning") {
    return "warning";
  }

  if (event.status === "error") {
    return "error";
  }

  return "neutral";
}

export function formatDateTime(value?: string): string {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function formatDuration(durationMs?: number): string {
  if (durationMs === undefined) {
    return "-";
  }

  if (durationMs < 1000) {
    return `${durationMs}ms`;
  }

  return `${(durationMs / 1000).toFixed(1)}s`;
}

export function formatRunSummary(run: RunRecord): string {
  if (!run.summary) {
    return "No summary yet";
  }

  return `${run.summary.selectedArticles} articles · ${run.summary.selectedRepositories} repos · ${run.summary.notificationStatus}`;
}

export function formatTokenCount(value?: number): string {
  if (value === undefined) {
    return "未记录";
  }

  return new Intl.NumberFormat("zh-CN").format(value);
}

export function formatLlmUsage(run: RunRecord): string {
  const usage = run.summary?.llmUsage ?? run.summary?.digest?.usage;

  if (!usage) {
    return "未记录";
  }

  const input = formatTokenCount(usage.inputTokens);
  const output = formatTokenCount(usage.outputTokens);
  const total =
    usage.totalTokens !== undefined
      ? ` · total ${formatTokenCount(usage.totalTokens)}`
      : "";

  return `input ${input} · output ${output}${total}`;
}

export function formatSignalCount(run: RunRecord): string {
  const articles = run.summary?.selectedArticles ?? 0;
  const repositories = run.summary?.selectedRepositories ?? 0;

  return `${articles + repositories} signals`;
}

export function formatNotificationStatus(run: RunRecord): string {
  return run.summary?.notificationStatus ?? "none";
}
