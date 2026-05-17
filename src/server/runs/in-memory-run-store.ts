import type {
  CreateRunInput,
  FinishRunInput,
  RunEvent,
  RunRecord,
  RunStatus,
  RunStore,
  RunWithEvents,
} from "@/src/server/runs/types";

export class InMemoryRunStore implements RunStore {
  private readonly runs = new Map<string, RunRecord>();
  private readonly events = new Map<string, RunEvent[]>();

  async createRun(input: CreateRunInput): Promise<RunRecord> {
    const existing = await this.findByRunKey(input.runKey);

    if (existing) {
      return existing;
    }

    const run: RunRecord = {
      runId: input.runId,
      runKey: input.runKey,
      status: "accepted",
      trigger: input.trigger,
      createdAt: input.createdAt,
      message: input.message,
      errors: [],
    };

    this.runs.set(run.runId, run);
    this.events.set(run.runId, []);

    return run;
  }

  async markRunning(runId: string, startedAt = new Date().toISOString()): Promise<void> {
    this.updateRun(runId, {
      status: "running",
      startedAt,
      message: "Daily digest job is running.",
    });
  }

  async appendEvent(event: RunEvent): Promise<void> {
    const events = this.events.get(event.runId) ?? [];
    events.push(event);
    this.events.set(event.runId, events);
  }

  async markSucceeded(runId: string, input: FinishRunInput): Promise<void> {
    this.finishRun(runId, "success", input);
  }

  async markPartialSucceeded(runId: string, input: FinishRunInput): Promise<void> {
    this.finishRun(runId, "partial_success", input);
  }

  async markFailed(runId: string, input: FinishRunInput): Promise<void> {
    this.finishRun(runId, "failed", input);
  }

  async findByRunKey(runKey: string): Promise<RunRecord | null> {
    return [...this.runs.values()].find((run) => run.runKey === runKey) ?? null;
  }

  async getRun(runId: string): Promise<RunWithEvents | null> {
    const run = this.runs.get(runId);

    if (!run) {
      return null;
    }

    return {
      run,
      events: this.events.get(runId) ?? [],
    };
  }

  async listRecentRuns(limit: number): Promise<RunRecord[]> {
    return [...this.runs.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  private finishRun(
    runId: string,
    status: Extract<RunStatus, "success" | "partial_success" | "failed">,
    input: FinishRunInput,
  ): void {
    const run = this.requireRun(runId);
    const finishedAt = input.finishedAt ?? new Date().toISOString();
    const startedAt = run.startedAt ?? run.createdAt;

    this.runs.set(runId, {
      ...run,
      status,
      finishedAt,
      durationMs: Date.parse(finishedAt) - Date.parse(startedAt),
      message: input.message,
      summary: input.summary,
      errors: input.errors,
    });
  }

  private updateRun(runId: string, patch: Partial<RunRecord>): void {
    const run = this.requireRun(runId);
    this.runs.set(runId, { ...run, ...patch });
  }

  private requireRun(runId: string): RunRecord {
    const run = this.runs.get(runId);

    if (!run) {
      throw new Error(`Run not found: ${runId}`);
    }

    return run;
  }
}
