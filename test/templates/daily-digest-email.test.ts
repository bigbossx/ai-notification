import { describe, expect, it } from "vitest";
import { renderDailyDigestEmail } from "@/src/server/templates/daily-digest-email";
import type { DailyDigestSummary } from "@/src/server/llm/types";

describe("renderDailyDigestEmail", () => {
  it("renders subject, HTML, and plain text email content", () => {
    const summary: DailyDigestSummary = {
      title: "AI Daily Digest",
      date: "2026-05-16",
      articles: [
        {
          title: "Article <one>",
          url: "https://example.com/article",
          source: "hn",
          summary: "Article summary",
          whyItMatters: "Why it matters for learning",
        },
      ],
      repositories: [
        {
          title: "acme/agent",
          url: "https://github.com/acme/agent",
          source: "github",
          summary: "Repo summary",
          howItWorks: "Uses tools and workflows",
          whyItMatters: "Why it matters for building",
        },
      ],
    };

    const email = renderDailyDigestEmail(summary);

    expect(email.subject).toBe("AI Daily Digest - 2026-05-16");
    expect(email.html).toContain("AI Daily Digest");
    expect(email.html).toContain("Article &lt;one&gt;");
    expect(email.html).toContain("https://github.com/acme/agent");
    expect(email.html).toContain("Why it matters");
    expect(email.text).toContain("Article <one>");
    expect(email.text).toContain("How it works: Uses tools and workflows");
  });
});
