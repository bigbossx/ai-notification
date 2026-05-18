import { Badge } from "@/src/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
import {
  formatDateTime,
  formatNotificationStatus,
  formatRunSummary,
  getRunStatusLabel,
  getRunStatusTone,
} from "@/src/app/runs/format";
import type { RunRecord } from "@/src/app/runs/types";

export function RunRadar({
  runs,
  selectedRunId,
  isLoading,
  onSelectRun,
}: {
  runs: RunRecord[];
  selectedRunId: string | null;
  isLoading: boolean;
  onSelectRun: (runId: string) => void;
}) {
  return (
    <Card className="terminal-panel radar-panel">
      <CardHeader className="terminal-panel-header">
        <div>
          <CardTitle>Run Radar</CardTitle>
          <CardDescription>最近触发的日报任务</CardDescription>
        </div>
        <span className="panel-count">{runs.length}</span>
      </CardHeader>
      {isLoading ? (
        <TerminalEmptyState title="Scanning runs" message="正在读取最近的日报运行记录。" />
      ) : runs.length === 0 ? (
        <TerminalEmptyState title="No runs detected" message="手动触发 cron route 后，这里会显示最近的 run。" />
      ) : (
        <div className="radar-list">
          {runs.map((run) => (
            <button
              className={`radar-item radar-${getRunStatusTone(run.status)} ${
                run.runId === selectedRunId ? "is-selected" : ""
              }`}
              key={run.runId}
              type="button"
              onClick={() => onSelectRun(run.runId)}
            >
              <span className="radar-item-topline">
                <span className="radar-title">{run.runKey}</span>
                <Badge variant={getRunStatusTone(run.status)}>
                  {getRunStatusLabel(run.status)}
                </Badge>
              </span>
              <span className="radar-meta">
                {run.trigger} · {formatDateTime(run.createdAt)}
              </span>
              <span className="radar-summary">{formatRunSummary(run)}</span>
              <span className="radar-delivery">delivery: {formatNotificationStatus(run)}</span>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}

function TerminalEmptyState({ title, message }: { title: string; message: string }) {
  return (
    <div className="terminal-empty-state">
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  );
}
