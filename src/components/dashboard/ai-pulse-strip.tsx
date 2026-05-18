import { Card, CardContent } from "@/src/components/ui/card";
import {
  formatDuration,
  formatLlmUsage,
  formatNotificationStatus,
  formatSignalCount,
  getRunStatusLabel,
  getRunStatusTone,
} from "@/src/app/runs/format";
import type { RunRecord } from "@/src/app/runs/types";

export function AiPulseStrip({
  run,
  runCount,
}: {
  run: RunRecord | null;
  runCount: number;
}) {
  return (
    <section className="pulse-strip" aria-label="AI pulse overview">
      <PulseCard
        label="Run Status"
        value={run ? getRunStatusLabel(run.status) : "No run"}
        helper={run ? run.message : "Waiting for the first digest"}
        tone={run ? getRunStatusTone(run.status) : "neutral"}
      />
      <PulseCard
        label="Signal Count"
        value={run ? formatSignalCount(run) : "0 signals"}
        helper={`${runCount} runs in memory`}
      />
      <PulseCard
        label="LLM Tokens"
        value={run ? formatLlmUsage(run) : "未记录"}
        helper="input / output / total"
        mono
      />
      <PulseCard
        label="Latency"
        value={run ? formatDuration(run.durationMs) : "-"}
        helper="workflow duration"
      />
      <PulseCard
        label="Delivery"
        value={run ? formatNotificationStatus(run) : "none"}
        helper="notification provider result"
      />
    </section>
  );
}

function PulseCard({
  label,
  value,
  helper,
  tone = "neutral",
  mono = false,
}: {
  label: string;
  value: string;
  helper: string;
  tone?: "neutral" | "success" | "warning" | "error";
  mono?: boolean;
}) {
  return (
    <Card className={`pulse-card pulse-${tone}`}>
      <CardContent className="pulse-card-content">
        <span>{label}</span>
        <strong className={mono ? "mono-value" : undefined}>{value}</strong>
        <p>{helper}</p>
      </CardContent>
    </Card>
  );
}
