# AI Intelligence Terminal UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将首页 dashboard 重构为 `AI Intelligence Terminal`，让 AI 内容成为主舞台，同时保留 run history、token usage、timeline 和错误调试能力。

**Architecture:** `app/page.tsx` 只保留数据加载和页面装配状态，展示逻辑拆到 `src/components/dashboard/*`。基础 UI 仍使用已有 `src/components/ui/*`，格式化逻辑继续放在 `src/app/runs/format.ts`。

**Tech Stack:** Next.js App Router, TypeScript, React client components, CSS, Vitest。

---

## File Structure

- Modify: `app/page.tsx`，保留 fetch state、selected run、active feed filter、monitor tab，并装配 dashboard components。
- Modify: `app/globals.css`，替换当前普通 dashboard 样式为 terminal/radar 风格。
- Create: `src/components/dashboard/ai-pulse-strip.tsx`，展示状态、信号量、token、耗时、通知状态。
- Create: `src/components/dashboard/run-radar.tsx`，展示 run history 列表。
- Create: `src/components/dashboard/intelligence-feed.tsx`，展示 digest title、filter 和内容卡片。
- Create: `src/components/dashboard/intelligence-card.tsx`，展示 article/repository intelligence item。
- Create: `src/components/dashboard/system-monitor.tsx`，展示 timeline/errors/metadata。
- Create: `src/components/dashboard/types.ts`，放 dashboard 局部 union types。
- Modify: `src/app/runs/format.ts`，增加 notification/status helper 和 signal count helper。
- Modify: `test/app/runs-format.test.ts`，覆盖新增格式化 helper。
- Modify: `README.md`，补充 `AI Intelligence Terminal` 首页说明。

## Task 1: Dashboard Format Helpers

**Files:**
- Modify: `src/app/runs/format.ts`
- Modify: `test/app/runs-format.test.ts`

- [ ] **Step 1: Add helper tests**

Add expectations for:

```ts
expect(formatSignalCount(run)).toBe("6 signals");
expect(formatNotificationStatus(run)).toBe("sent");
```

- [ ] **Step 2: Implement helpers**

Add:

```ts
export function formatSignalCount(run: RunRecord): string {
  const articles = run.summary?.selectedArticles ?? 0;
  const repositories = run.summary?.selectedRepositories ?? 0;
  return `${articles + repositories} signals`;
}

export function formatNotificationStatus(run: RunRecord): string {
  return run.summary?.notificationStatus ?? "none";
}
```

- [ ] **Step 3: Verify**

Run: `pnpm test -- test/app/runs-format.test.ts`

Expected: format helper tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/app/runs/format.ts test/app/runs-format.test.ts
git commit -m "feat: add dashboard format helpers"
```

## Task 2: Component Split

**Files:**
- Create: `src/components/dashboard/types.ts`
- Create: `src/components/dashboard/ai-pulse-strip.tsx`
- Create: `src/components/dashboard/run-radar.tsx`
- Create: `src/components/dashboard/intelligence-card.tsx`
- Create: `src/components/dashboard/intelligence-feed.tsx`
- Create: `src/components/dashboard/system-monitor.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create dashboard local types**

Create:

```ts
export type FeedFilter = "all" | "articles" | "repositories";
export type MonitorTab = "timeline" | "errors" | "metadata";
```

- [ ] **Step 2: Move pulse strip into component**

`AiPulseStrip` accepts `run: RunRecord | null` and `runCount: number`.

- [ ] **Step 3: Move run list into component**

`RunRadar` accepts `runs`, `selectedRunId`, `isLoading`, and `onSelectRun`.

- [ ] **Step 4: Move digest content into component**

`IntelligenceFeed` accepts `run` plus `activeFilter` / `onFilterChange`.

- [ ] **Step 5: Move item card into component**

`IntelligenceCard` accepts a `DigestSummaryItem`, index, and kind.

- [ ] **Step 6: Move events/errors/metadata into component**

`SystemMonitor` accepts `detail`, `activeTab`, and `onTabChange`.

- [ ] **Step 7: Simplify page**

`app/page.tsx` should import the dashboard components and no longer define large nested display functions.

- [ ] **Step 8: Verify**

Run: `pnpm build`

Expected: Next.js build passes.

- [ ] **Step 9: Commit**

```bash
git add app/page.tsx src/components/dashboard
git commit -m "feat: split intelligence dashboard components"
```

## Task 3: Terminal Visual System

**Files:**
- Modify: `app/globals.css`

- [ ] **Step 1: Implement layout**

Use:

```css
.terminal-grid {
  display: grid;
  grid-template-columns: minmax(300px, 0.72fr) minmax(520px, 1.45fr) minmax(300px, 0.83fr);
}
```

- [ ] **Step 2: Implement dark monitor panel**

Add `.monitor-panel`, `.monitor-tabs`, `.monitor-event`, `.metadata-row` styles.

- [ ] **Step 3: Implement feed cards**

Add `.feed-toolbar`, `.feed-filter`, `.intel-card`, `.intel-card-header`, `.intel-insight-grid` styles.

- [ ] **Step 4: Implement responsive rules**

At `1100px`, make monitor full width below feed. At `760px`, make all panels single column.

- [ ] **Step 5: Verify visually**

Run `pnpm dev`, open local page, inspect desktop and mobile viewport. Empty state must not look broken.

- [ ] **Step 6: Commit**

```bash
git add app/globals.css
git commit -m "feat: style intelligence terminal dashboard"
```

## Task 4: Docs and Final Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README**

Mention that the homepage is now `AI Intelligence Terminal`, with `Run Radar`, `Intelligence Feed`, and `System Monitor`.

- [ ] **Step 2: Run tests**

Run: `pnpm test`

Expected: all tests pass.

- [ ] **Step 3: Run build**

Run: `pnpm build`

Expected: build passes.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: document intelligence terminal dashboard"
```

