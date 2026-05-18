import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import type { MonitorTab } from "@/src/components/dashboard/types";
import {
  formatDateTime,
  formatDuration,
  formatLlmUsage,
  formatNotificationStatus,
  getEventTone,
} from "@/src/app/runs/format";
import type { RunDetail } from "@/src/app/runs/types";

const tabs: Array<{ value: MonitorTab; label: string }> = [
  { value: "timeline", label: "Timeline" },
  { value: "errors", label: "Errors" },
  { value: "metadata", label: "Metadata" },
];

export function SystemMonitor({
  detail,
  activeTab,
  onTabChange,
}: {
  detail: RunDetail | null;
  activeTab: MonitorTab;
  onTabChange: (tab: MonitorTab) => void;
}) {
  return (
    <Card className="monitor-panel">
      <CardHeader className="monitor-header">
        <div>
          <CardTitle>System Monitor</CardTitle>
          <p>{detail ? detail.run.status : "no active run"}</p>
        </div>
      </CardHeader>
      <CardContent className="monitor-content">
        <div className="monitor-tabs" role="tablist" aria-label="System monitor sections">
          {tabs.map((tab) => (
            <button
              className={`monitor-tab ${activeTab === tab.value ? "is-active" : ""}`}
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              onClick={() => onTabChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {!detail ? <MonitorEmptyState message="Select a run to inspect telemetry." /> : null}
        {detail && activeTab === "timeline" ? <Timeline detail={detail} /> : null}
        {detail && activeTab === "errors" ? <Errors detail={detail} /> : null}
        {detail && activeTab === "metadata" ? <Metadata detail={detail} /> : null}
      </CardContent>
    </Card>
  );
}

function Timeline({ detail }: { detail: RunDetail }) {
  if (detail.events.length === 0) {
    return <MonitorEmptyState message="No telemetry events recorded." />;
  }

  return (
    <div className="monitor-timeline">
      {detail.events.map((event) => (
        <div className="monitor-event" key={event.eventId}>
          <span className={`monitor-dot tone-${getEventTone(event)}`} />
          <div>
            <strong>{event.type}</strong>
            <p>{event.message}</p>
            <small>
              {event.stage} · {formatDateTime(event.createdAt)}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

function Errors({ detail }: { detail: RunDetail }) {
  if (detail.run.errors.length === 0) {
    return <MonitorEmptyState message="No errors recorded." />;
  }

  return (
    <div className="monitor-error-list">
      {detail.run.errors.map((error, index) => (
        <div className="monitor-error" key={`${error.stage}-${index}`}>
          <strong>{error.stage}</strong>
          <p>{error.message}</p>
          {error.hint ? <small>{error.hint}</small> : null}
        </div>
      ))}
    </div>
  );
}

function Metadata({ detail }: { detail: RunDetail }) {
  const rows = [
    ["Run ID", detail.run.runId],
    ["Run Key", detail.run.runKey],
    ["Trigger", detail.run.trigger],
    ["Created", formatDateTime(detail.run.createdAt)],
    ["Duration", formatDuration(detail.run.durationMs)],
    ["Tokens", formatLlmUsage(detail.run)],
    ["Delivery", formatNotificationStatus(detail.run)],
  ];

  return (
    <div className="metadata-list">
      {rows.map(([label, value]) => (
        <div className="metadata-row" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function MonitorEmptyState({ message }: { message: string }) {
  return (
    <div className="monitor-empty-state">
      <p>{message}</p>
    </div>
  );
}
