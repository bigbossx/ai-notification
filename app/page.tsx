"use client";

export default function HomePage() {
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
        <button className="primary-button" type="button">
          刷新
        </button>
      </header>

      <section className="dashboard-grid" aria-label="日报运行 dashboard">
        <div className="panel">
          <div className="panel-header">
            <h2>最近 Runs</h2>
            <span className="muted">0 runs</span>
          </div>
          <div className="empty-state">
            <h3>还没有运行记录</h3>
            <p>手动触发 cron route 后，这里会显示最近的 run。</p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2>Run 详情</h2>
            <span className="muted">未选择</span>
          </div>
          <div className="empty-state">
            <h3>选择一个 run</h3>
            <p>事件流、错误信息和通知结果会显示在这里。</p>
          </div>
        </div>
      </section>
    </main>
  );
}
