"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Button } from "@/src/components/ui/button";
import { AiPulseStrip } from "@/src/components/dashboard/ai-pulse-strip";
import { IntelligenceFeed } from "@/src/components/dashboard/intelligence-feed";
import { RunRadar } from "@/src/components/dashboard/run-radar";
import { SystemMonitor } from "@/src/components/dashboard/system-monitor";
import type { FeedFilter, MonitorTab } from "@/src/components/dashboard/types";
import { fetchRunDetail, fetchRuns } from "@/src/app/runs/api";
import type { RunDetail, RunRecord } from "@/src/app/runs/types";

export default function HomePage() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [isLoadingRuns, setIsLoadingRuns] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>("all");
  const [activeMonitorTab, setActiveMonitorTab] = useState<MonitorTab>("timeline");

  async function loadRuns() {
    setIsLoadingRuns(true);
    setError(null);

    try {
      const nextRuns = await fetchRuns();
      setRuns(nextRuns);
      const nextSelectedRunId = selectedRunId ?? nextRuns[0]?.runId ?? null;
      setSelectedRunId(nextSelectedRunId);

      if (nextSelectedRunId) {
        await loadRunDetail(nextSelectedRunId);
      } else {
        setDetail(null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "加载 runs 失败");
    } finally {
      setIsLoadingRuns(false);
    }
  }

  async function loadRunDetail(runId: string) {
    setIsLoadingDetail(true);
    setError(null);

    try {
      setDetail(await fetchRunDetail(runId));
      setSelectedRunId(runId);
      setActiveFilter("all");
      setActiveMonitorTab("timeline");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "加载 run 详情失败");
    } finally {
      setIsLoadingDetail(false);
    }
  }

  useEffect(() => {
    void loadRuns();
    // Initial load only. Refresh button handles later reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="terminal-shell">
      <header className="command-bar">
        <div>
          <p className="eyebrow">AI Notification</p>
          <h1>AI Intelligence Terminal</h1>
          <p className="header-copy">
            Daily AI signal, model output, and delivery telemetry.
          </p>
        </div>
        <Button type="button" onClick={() => void loadRuns()}>
          {isLoadingRuns ? "Scanning" : "Refresh"}
        </Button>
      </header>

      {error ? (
        <Alert className="terminal-alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <AiPulseStrip run={detail?.run ?? null} runCount={runs.length} />

      {isLoadingDetail ? (
        <div className="loading-ribbon">Loading selected run telemetry...</div>
      ) : null}

      <section className="terminal-grid" aria-label="AI intelligence terminal">
        <RunRadar
          runs={runs}
          selectedRunId={selectedRunId}
          isLoading={isLoadingRuns}
          onSelectRun={(runId) => void loadRunDetail(runId)}
        />
        <IntelligenceFeed
          run={detail?.run ?? null}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />
        <SystemMonitor
          detail={detail}
          activeTab={activeMonitorTab}
          onTabChange={setActiveMonitorTab}
        />
      </section>
    </main>
  );
}
