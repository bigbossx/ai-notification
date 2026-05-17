import type { DailyDigestSummary, DigestSummaryItem } from "@/src/server/llm/types";

export type RenderedEmail = {
  subject: string;
  html: string;
  text: string;
};

export function renderDailyDigestEmail(
  summary: DailyDigestSummary,
): RenderedEmail {
  const subject = `AI Daily Digest - ${summary.date}`;

  return {
    subject,
    html: renderHtml(summary),
    text: renderText(summary),
  };
}

function renderHtml(summary: DailyDigestSummary): string {
  return `<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #111827;">
    <h1>${escapeHtml(summary.title)}</h1>
    <p style="color: #6b7280;">${escapeHtml(summary.date)}</p>
    ${renderSectionHtml("AI 文章", summary.articles)}
    ${renderSectionHtml("GitHub 项目", summary.repositories)}
  </body>
</html>`;
}

function renderSectionHtml(title: string, items: DigestSummaryItem[]): string {
  if (items.length === 0) {
    return "";
  }

  return `<h2>${escapeHtml(title)}</h2>
${items
  .map(
    (item) => `<article style="margin-bottom: 24px;">
  <h3><a href="${escapeHtml(item.url)}">${escapeHtml(item.title)}</a></h3>
  <p><strong>Summary:</strong> ${escapeHtml(item.summary)}</p>
  ${
    item.howItWorks
      ? `<p><strong>How it works:</strong> ${escapeHtml(item.howItWorks)}</p>`
      : ""
  }
  <p><strong>Why it matters:</strong> ${escapeHtml(item.whyItMatters)}</p>
  <p style="color: #6b7280;">Source: ${escapeHtml(item.source)}</p>
</article>`,
  )
  .join("\n")}`;
}

function renderText(summary: DailyDigestSummary): string {
  return [
    summary.title,
    summary.date,
    "",
    renderSectionText("AI 文章", summary.articles),
    renderSectionText("GitHub 项目", summary.repositories),
  ]
    .filter(Boolean)
    .join("\n");
}

function renderSectionText(title: string, items: DigestSummaryItem[]): string {
  if (items.length === 0) {
    return "";
  }

  return [
    title,
    ...items.map((item) =>
      [
        `- ${item.title}`,
        `  Link: ${item.url}`,
        `  Summary: ${item.summary}`,
        item.howItWorks ? `  How it works: ${item.howItWorks}` : "",
        `  Why it matters: ${item.whyItMatters}`,
        `  Source: ${item.source}`,
      ]
        .filter(Boolean)
        .join("\n"),
    ),
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
