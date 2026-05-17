import type { RunTrigger } from "@/src/server/runs/types";

export type RunContext = {
  runId: string;
  runKey: string;
  trigger: RunTrigger;
  createdAt: string;
};

type CreateRunContextInput = {
  now?: Date;
  runKey?: string;
  trigger: RunTrigger;
};

export function createRunContext({
  now = new Date(),
  runKey,
  trigger,
}: CreateRunContextInput): RunContext {
  const date = now.toISOString().slice(0, 10);
  const compactTime = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const suffix = crypto.randomUUID().slice(0, 8);

  return {
    runId: `run_${compactTime}_${suffix}`,
    runKey: runKey ?? `daily-digest:${date}`,
    trigger,
    createdAt: now.toISOString(),
  };
}
