import type { RunDetail, RunRecord } from "@/src/app/runs/types";

export async function fetchRuns(): Promise<RunRecord[]> {
  const response = await fetch("/api/runs", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load runs: ${response.status}`);
  }

  const data = (await response.json()) as { runs?: RunRecord[] };

  return data.runs ?? [];
}

export async function fetchRunDetail(runId: string): Promise<RunDetail> {
  const response = await fetch(`/api/runs/${encodeURIComponent(runId)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load run detail: ${response.status}`);
  }

  const data = (await response.json()) as RunDetail;

  return {
    run: data.run,
    events: data.events ?? [],
  };
}
