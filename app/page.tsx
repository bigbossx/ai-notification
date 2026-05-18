"use client";

import { useEffect, useState } from "react";
import { fetchRunDetail, fetchRuns } from "@/src/app/runs/api";
import type { RunDetail, RunRecord } from "@/src/app/runs/types";

export default function HomePage() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [isLoadingRuns, setIsLoadingRuns] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">AI Notification</p>
          <h1>日报运行记录</h1>
          <p className="header-copy">
            查看每日 AI digest 的触发、执行、通知状态和事件流。
          </p>
        </div>
        <button className="primary-button" type="button" onClick={() => void loadRuns()}>
          {isLoadingRuns ? "刷新中" : "刷新"}
        </button>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}

      <section className="dashboard-grid" aria-label="日报运行 dashboard">
        <div className="panel">
          <div className="panel-header">
            <h2>最近 Runs</h2>
            <span className="muted">{runs.length} runs</span>
          </div>
          {isLoadingRuns ? (
            <div className="empty-state">
              <h3>正在加载</h3>
              <p>正在读取最近的日报运行记录。</p>
            </div>
          ) : runs.length === 0 ? (
            <div className="empty-state">
              <h3>还没有运行记录</h3>
              <p>手动触发 cron route 后，这里会显示最近的 run。</p>
            </div>
          ) : (
            <div className="run-list">
              {runs.map((run) => (
                <button
                  className={`run-list-item ${
                    run.runId === selectedRunId ? "is-selected" : ""
                  }`}
                  key={run.runId}
                  type="button"
                  onClick={() => void loadRunDetail(run.runId)}
                >
                  <span className="run-title">{run.runKey}</span>
                  <span className="run-meta">
                    {run.status} · {run.trigger}
                  </span>
                  <span className="run-message">{run.message}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>Run 详情</h2>
            <span className="muted">
              {detail ? detail.run.status : isLoadingDetail ? "加载中" : "未选择"}
            </span>
          </div>
          {isLoadingDetail ? (
            <div className="empty-state">
              <h3>正在加载</h3>
              <p>正在读取 run 详情和事件流。</p>
            </div>
          ) : detail ? (
            <div className="detail-body">
              <div className="detail-block">
                <h3>{detail.run.runKey}</h3>
                <p>{detail.run.message}</p>
              </div>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Run ID</span>
                  <strong>{detail.run.runId}</strong>
                </div>
                <div>
                  <span className="detail-label">Trigger</span>
                  <strong>{detail.run.trigger}</strong>
                </div>
                <div>
                  <span className="detail-label">Created</span>
                  <strong>{detail.run.createdAt}</strong>
                </div>
              </div>
              {detail.run.errors.length > 0 ? (
                <div className="detail-block">
                  <h3>Errors</h3>
                  {detail.run.errors.map((runError, index) => (
                    <div className="error-item" key={`${runError.stage}-${index}`}>
                      <strong>{runError.stage}</strong>
                      <p>{runError.message}</p>
                      {runError.hint ? <small>{runError.hint}</small> : null}
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="detail-block">
                <h3>Events</h3>
                {detail.events.length === 0 ? (
                  <p className="muted">还没有事件。</p>
                ) : (
                  <div className="event-list">
                    {detail.events.map((event) => (
                      <div className="event-item" key={event.eventId}>
                        <span className={`event-dot event-${event.status}`} />
                        <div>
                          <strong>{event.type}</strong>
                          <p>{event.message}</p>
                          <small>
                            {event.stage} · {event.createdAt}
                          </small>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h3>选择一个 run</h3>
              <p>事件流、错误信息和通知结果会显示在这里。</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
