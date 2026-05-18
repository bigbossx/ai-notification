import type { DigestSummaryItem } from "@/src/app/runs/types";

export function IntelligenceCard({
  item,
  index,
  kind,
}: {
  item: DigestSummaryItem;
  index: number;
  kind: "article" | "repository";
}) {
  return (
    <article className={`intel-card intel-card-${kind}`}>
      <div className="intel-card-index">{String(index + 1).padStart(2, "0")}</div>
      <div className="intel-card-body">
        <div className="intel-card-header">
          <div>
            <span className="intel-kind">{kind === "article" ? "ARTICLE" : "REPOSITORY"}</span>
            <a href={item.url} target="_blank" rel="noreferrer">
              {item.title}
            </a>
          </div>
          <span className="source-chip">{item.source}</span>
        </div>
        <p className="intel-summary">{item.summary}</p>
        <div className="intel-insight-grid">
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
