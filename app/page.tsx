"use client";

import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Separator } from "@/src/components/ui/separator";
import { fetchRunDetail, fetchRuns } from "@/src/app/runs/api";
import {
  formatDateTime,
  formatDuration,
  formatLlmUsage,
  formatRunSummary,
  getEventTone,
  getRunStatusLabel,
  getRunStatusTone,
} from "@/src/app/runs/format";
import type { DigestSummaryItem, RunDetail, RunEvent, RunRecord } from "@/src/app/runs/types";

type DetailTab = "digest" | "events" | "errors";

const detailTabs: Array<{ value: DetailTab; label: string }> = [
  { value: "digest", label: "AI 内容" },
  { value: "events", label: "事件流" },
  { value: "errors", label: "错误" },
];

export default function HomePage() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [detail, setDetail] = useState<RunDetail | null>(null);
  const [isLoadingRuns, setIsLoadingRuns] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("digest");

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
          <h1>AI 日报控制台</h1>
          <p className="header-copy">
            追踪每日 digest 的执行状态、LLM 消耗和实际生成内容。
          </p>
        </div>
        <Button type="button" onClick={() => void loadRuns()}>
          {isLoadingRuns ? "刷新中" : "刷新"}
        </Button>
      </header>

      {error ? (
        <Alert className="dashboard-alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <section className="metric-grid" aria-label="日报运行概览">
        <MetricCard label="最近运行" value={`${runs.length}`} helper="内存中的 run history" />
        <MetricCard
          label="当前状态"
          value={detail ? getRunStatusLabel(detail.run.status) : "未选择"}
          helper={detail ? detail.run.message : "选择一个 run 查看详情"}
          tone={detail ? getRunStatusTone(detail.run.status) : "neutral"}
        />
        <MetricCard
          label="Token 消耗"
          value={detail ? formatLlmUsage(detail.run) : "未记录"}
          helper="由 LLM provider 返回 usage 时自动记录"
        />
      </section>

      <section className="dashboard-grid" aria-label="日报运行 dashboard">
        <Card className="dashboard-panel">
          <CardHeader className="dashboard-panel-header">
            <div>
              <CardTitle>最近 Runs</CardTitle>
              <CardDescription>最近触发的日报任务</CardDescription>
            </div>
            <span className="muted">{runs.length} runs</span>
          </CardHeader>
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
                  <span className="run-title-row">
                    <span className="run-title">{run.runKey}</span>
                    <Badge variant={getRunStatusTone(run.status)}>
                      {getRunStatusLabel(run.status)}
                    </Badge>
                  </span>
                  <span className="run-meta">
                    {run.trigger} · {formatDateTime(run.createdAt)}
                  </span>
                  <span className="run-message">{formatRunSummary(run)}</span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="dashboard-panel">
          <CardHeader className="dashboard-panel-header">
            <div>
              <CardTitle>Run 详情</CardTitle>
              <CardDescription>事件流、错误和摘要信息</CardDescription>
            </div>
            <span className="muted">
              {detail ? detail.run.status : isLoadingDetail ? "加载中" : "未选择"}
            </span>
          </CardHeader>
          {isLoadingDetail ? (
            <div className="empty-state">
              <h3>正在加载</h3>
              <p>正在读取 run 详情和事件流。</p>
            </div>
          ) : detail ? (
            <CardContent className="detail-body">
              <div className="detail-hero">
                <div>
                  <div className="detail-title-row">
                    <h3>{detail.run.runKey}</h3>
                    <Badge variant={getRunStatusTone(detail.run.status)}>
                      {getRunStatusLabel(detail.run.status)}
                    </Badge>
                  </div>
                  <p>{detail.run.message}</p>
                </div>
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
                  <strong>{formatDateTime(detail.run.createdAt)}</strong>
                </div>
                <div>
                  <span className="detail-label">Duration</span>
                  <strong>{formatDuration(detail.run.durationMs)}</strong>
                </div>
                <div>
                  <span className="detail-label">Summary</span>
                  <strong>{formatRunSummary(detail.run)}</strong>
                </div>
                <div>
                  <span className="detail-label">LLM Usage</span>
                  <strong>{formatLlmUsage(detail.run)}</strong>
                </div>
              </div>
              <Separator className="detail-separator" />

              <div className="detail-tabs" role="tablist" aria-label="Run detail sections">
                {detailTabs.map((tab) => (
                  <button
                    className={`detail-tab ${activeTab === tab.value ? "is-active" : ""}`}
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.value}
                    onClick={() => setActiveTab(tab.value)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "digest" ? <DigestPanel run={detail.run} /> : null}
              {activeTab === "events" ? <EventsPanel events={detail.events} /> : null}
              {activeTab === "errors" ? <ErrorsPanel run={detail.run} /> : null}
            </CardContent>
          ) : (
            <div className="empty-state">
              <h3>选择一个 run</h3>
              <p>事件流、错误信息和通知结果会显示在这里。</p>
            </div>
          )}
        </Card>
      </section>
    </main>
  );
}

function MetricCard({
  label,
  value,
  helper,
  tone = "neutral",
}: {
  label: string;
  value: string;
  helper: string;
  tone?: "neutral" | "success" | "warning" | "error";
}) {
  return (
    <Card className={`metric-card metric-${tone}`}>
      <CardContent className="metric-card-content">
        <span>{label}</span>
        <strong>{value}</strong>
        <p>{helper}</p>
      </CardContent>
    </Card>
  );
}

function DigestPanel({ run }: { run: RunRecord }) {
  const digest = run.summary?.digest;

  if (!digest) {
    return (
      <div className="empty-state inline-empty">
        <h3>还没有 AI 内容</h3>
        <p>这个 run 还没有保存 digest，可能还在执行中，或失败在 LLM 生成之前。</p>
      </div>
    );
  }

  return (
    <div className="digest-panel">
      <div className="digest-heading">
        <div>
          <span className="detail-label">Digest</span>
          <h3>{digest.title}</h3>
        </div>
        <span className="muted">{digest.date}</span>
      </div>
      <DigestSection title="AI 文章" items={digest.articles} emptyMessage="没有选中的文章。" />
      <DigestSection
        title="GitHub 项目"
        items={digest.repositories}
        emptyMessage="没有选中的 GitHub 项目。"
      />
    </div>
  );
}

function DigestSection({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: DigestSummaryItem[];
  emptyMessage: string;
}) {
  return (
    <section className="digest-section">
      <div className="section-heading">
        <h3>{title}</h3>
        <span className="muted">{items.length} items</span>
      </div>
      {items.length === 0 ? (
        <p className="muted">{emptyMessage}</p>
      ) : (
        <div className="digest-item-list">
          {items.map((item, index) => (
            <DigestItemCard item={item} index={index} key={`${item.url}-${index}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function DigestItemCard({ item, index }: { item: DigestSummaryItem; index: number }) {
  return (
    <article className="digest-item">
      <div className="digest-item-index">{index + 1}</div>
      <div>
        <div className="digest-item-header">
          <a href={item.url} target="_blank" rel="noreferrer">
            {item.title}
          </a>
          <span>{item.source}</span>
        </div>
        <p>{item.summary}</p>
        <div className="insight-grid">
          <div>
            <span>Why it matters</span>
            <p>{item.whyItMatters}</p>
          </div>
          {item.howItWorks ? (
            <div>
              <span>How it works</span>
              <p>{item.howItWorks}</p>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function EventsPanel({ events }: { events: RunEvent[] }) {
  if (events.length === 0) {
    return <p className="muted">还没有事件。</p>;
  }

  return (
    <div className="event-list">
      {events.map((event) => (
        <div className="event-item" key={event.eventId}>
          <span className={`event-dot tone-${getEventTone(event)}`} />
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

function ErrorsPanel({ run }: { run: RunRecord }) {
  if (run.errors.length === 0) {
    return (
      <div className="empty-state inline-empty">
        <h3>没有错误</h3>
        <p>这个 run 没有记录错误。</p>
      </div>
    );
  }

  return (
    <div className="error-list">
      {run.errors.map((runError, index) => (
        <div className="error-item" key={`${runError.stage}-${index}`}>
          <strong>{runError.stage}</strong>
          <p>{runError.message}</p>
          {runError.hint ? <small>{runError.hint}</small> : null}
        </div>
      ))}
    </div>
  );
}
