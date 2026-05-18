import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
import { IntelligenceCard } from "@/src/components/dashboard/intelligence-card";
import type { FeedFilter } from "@/src/components/dashboard/types";
import type { RunRecord } from "@/src/app/runs/types";

const filters: Array<{ value: FeedFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "articles", label: "Articles" },
  { value: "repositories", label: "Repos" },
];

export function IntelligenceFeed({
  run,
  activeFilter,
  onFilterChange,
}: {
  run: RunRecord | null;
  activeFilter: FeedFilter;
  onFilterChange: (filter: FeedFilter) => void;
}) {
  const digest = run?.summary?.digest;
  const showArticles = activeFilter === "all" || activeFilter === "articles";
  const showRepositories = activeFilter === "all" || activeFilter === "repositories";

  return (
    <Card className="terminal-panel feed-panel">
      <CardHeader className="terminal-panel-header feed-header">
        <div>
          <CardTitle>Intelligence Feed</CardTitle>
          <CardDescription>
            {digest ? `${digest.title} · ${digest.date}` : "AI 生成内容会显示在这里"}
          </CardDescription>
        </div>
        <div className="feed-filters" role="tablist" aria-label="Intelligence feed filters">
          {filters.map((filter) => (
            <button
              className={`feed-filter ${activeFilter === filter.value ? "is-active" : ""}`}
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter.value}
              onClick={() => onFilterChange(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="feed-content">
        {!digest ? (
          <div className="terminal-empty-state feed-empty">
            <h3>No intelligence packet</h3>
            <p>这个 run 还没有保存 digest，可能还在执行中，或失败在 LLM 生成之前。</p>
          </div>
        ) : (
          <div className="feed-sections">
            {showArticles ? (
              <FeedSection title="AI Articles" count={digest.articles.length}>
                {digest.articles.length === 0 ? (
                  <p className="muted">没有选中的文章。</p>
                ) : (
                  digest.articles.map((item, index) => (
                    <IntelligenceCard item={item} index={index} kind="article" key={`${item.url}-${index}`} />
                  ))
                )}
              </FeedSection>
            ) : null}
            {showRepositories ? (
              <FeedSection title="GitHub Repositories" count={digest.repositories.length}>
                {digest.repositories.length === 0 ? (
                  <p className="muted">没有选中的 GitHub 项目。</p>
                ) : (
                  digest.repositories.map((item, index) => (
                    <IntelligenceCard
                      item={item}
                      index={index}
                      kind="repository"
                      key={`${item.url}-${index}`}
                    />
                  ))
                )}
              </FeedSection>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function FeedSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="feed-section">
      <div className="feed-section-heading">
        <h3>{title}</h3>
        <span>{count} items</span>
      </div>
      <div className="feed-card-list">{children}</div>
    </section>
  );
}
