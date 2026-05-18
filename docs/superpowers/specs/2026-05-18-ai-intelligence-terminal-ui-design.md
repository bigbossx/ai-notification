# AI Intelligence Terminal UI 设计

## 背景

当前首页 dashboard 已经可以展示：

- 最近 run history。
- 当前 run 的执行状态、耗时、错误和事件流。
- LLM token usage。
- LLM 生成的 AI 文章和 GitHub 项目摘要。

但当前视觉仍偏普通后台，缺少鲜明产品气质。用户选择了方案 C：`AI Intelligence Terminal`。新的 UI 目标不是把页面做“花”，而是让它像一个每天早晨打开的个人 AI 情报雷达：快速判断系统是否正常、今天有什么值得关注、哪些项目值得深入研究。

## 设计目标

新的 UI 要满足：

- 一眼看到今日 AI pulse：状态、内容量、token、耗时、通知结果。
- AI 生成内容成为主舞台，而不是被事件日志淹没。
- 运行状态、错误、事件流仍然清晰可查，保留工程师可调试性。
- 视觉上有“情报终端”辨识度，但保持可读、克制、适合每天使用。
- 不引入假数据，不展示当前系统没有的 stars/score/trend 指标。

## 非目标

- 不做全黑赛博风。
- 不引入复杂图表库。
- 不做拖拽布局、用户自定义主题、复杂动画。
- 不做数据库或历史分页。
- 不做登录和多用户权限。

## 产品气质

关键词：

- Intelligence
- Terminal
- Radar
- Briefing
- Operational clarity

视觉方向：

- 主体使用浅色背景，保证阅读舒适。
- 局部使用深色 monitor panel，营造情报终端感。
- 状态色只用于关键判断：success、warning、error、neutral。
- 信息密度比普通 Notion 页面更高，但不能像传统监控系统一样压迫。

## 页面结构

首页分为四个区域：

```txt
┌────────────────────────────────────────────────────────────┐
│ Top Command Bar                                            │
│ AI Intelligence Terminal · Refresh                         │
├────────────────────────────────────────────────────────────┤
│ AI Pulse Strip                                             │
│ Status / Content / Token / Duration / Notification         │
├───────────────┬───────────────────────────┬────────────────┤
│ Run Radar     │ Intelligence Feed         │ System Monitor │
│ run list      │ AI articles + repos       │ timeline/meta  │
│               │                           │ errors         │
└───────────────┴───────────────────────────┴────────────────┘
```

### Top Command Bar

职责：

- 建立产品身份。
- 提供刷新动作。
- 展示当前页面语境。

内容：

- 标题：`AI Intelligence Terminal`
- 副标题：`Daily AI signal, model output, and delivery telemetry.`
- 操作：`Refresh`

视觉：

- 顶部区域不要做 hero。
- 标题可以更硬朗，字号 28-34px。
- 副标题使用 muted text。
- `Refresh` 使用深色按钮，hover 保持克制。

### AI Pulse Strip

职责：

- 让用户不用点进详情，就能判断今天的日报系统是否正常。

指标卡：

- `Run Status`：当前 run 状态。
- `Signal Count`：articles + repositories 数量。
- `LLM Tokens`：input/output/total。
- `Latency`：run duration。
- `Delivery`：notification status。

视觉：

- 五个小卡横向排列，移动端自动折行。
- 每张卡左上是 label，中间是 value，底部是 helper。
- status 卡顶部或左侧用状态色细线。
- token 卡可以使用等宽数字字体。

### Run Radar

职责：

- 展示历史 run。
- 快速切换当前 run。
- 一眼识别失败、部分成功、进行中。

内容：

- runKey。
- status badge。
- createdAt。
- selected articles/repositories。
- notificationStatus。

视觉：

- 左栏宽度固定在 300-360px。
- 列表项为紧凑情报条目，不使用大卡片。
- selected run 使用左侧状态色条。
- failed/partial_success 在列表里要足够显眼，但不能大面积红色。

### Intelligence Feed

职责：

- 展示 AI 生成的核心内容。
- 支持用户快速扫读，也能展开看原理说明。

内容结构：

- digest title 和 date。
- segment control：`All`、`Articles`、`Repos`。
- Article intelligence card。
- Repository intelligence card。

Article 卡片字段：

- title。
- source。
- summary。
- whyItMatters。
- url。

Repository 卡片字段：

- title。
- source。
- summary。
- whyItMatters。
- howItWorks。
- url。

视觉：

- 中栏是页面主舞台，宽度最大。
- 卡片不要过度圆角，保持 8px 以下。
- 每张卡顶部是 title + source badge。
- `summary` 是正文主内容。
- `whyItMatters` 和 `howItWorks` 使用 compact insight blocks。
- 外链动作用文本链接或小按钮，不喧宾夺主。

### System Monitor

职责：

- 让用户理解这次日报是怎么跑完的。
- 保留调试和故障定位能力。

内容：

- `Timeline`：events。
- `Errors`：run errors。
- `Metadata`：runId、trigger、createdAt、duration、token usage、notification status。

视觉：

- 右栏可以使用深色 panel。
- timeline 使用细线和小圆点，不使用大面积卡片。
- error 使用红色边框或红色文字，不整块强红背景。
- metadata 使用 key/value rows。

## 组件拆分

建议拆分：

```txt
app/page.tsx
src/app/runs/format.ts
src/components/dashboard/ai-pulse-strip.tsx
src/components/dashboard/run-radar.tsx
src/components/dashboard/intelligence-feed.tsx
src/components/dashboard/system-monitor.tsx
src/components/dashboard/intelligence-card.tsx
src/components/ui/*
```

边界：

- `app/page.tsx` 负责数据请求、选中 run、active filter/tab 状态。
- `dashboard/*` 组件只负责展示和局部交互。
- `runs/format.ts` 继续负责状态文案、时间、耗时、token 格式化。
- `ui/*` 保持基础组件，不放业务逻辑。

## 数据映射

当前 UI 只使用已有字段：

- `run.status` -> status badge / pulse status。
- `run.summary.selectedArticles` -> signal count。
- `run.summary.selectedRepositories` -> signal count。
- `run.summary.notificationStatus` -> delivery。
- `run.summary.llmUsage` 或 `run.summary.digest.usage` -> token。
- `run.durationMs` -> latency。
- `run.summary.digest.articles` -> article cards。
- `run.summary.digest.repositories` -> repository cards。
- `events` -> system timeline。
- `run.errors` -> error panel。

如果字段缺失：

- digest 缺失：展示 terminal-style empty state。
- usage 缺失：展示 `未记录`。
- events 为空：展示 `No telemetry events recorded.`。
- errors 为空：展示 `No errors recorded.`。

## 状态视觉规则

状态映射：

- `accepted`：neutral / indigo。
- `running`：neutral / indigo。
- `success`：success / green。
- `partial_success`：warning / amber。
- `failed`：error / red。

原则：

- success 不需要大面积绿色。
- failed 要醒目，但只用在 badge、左侧条、monitor 重点文本。
- warning 用 amber，表示需要关注但不是彻底失败。

## 响应式

桌面端：

- 三栏布局：Run Radar / Intelligence Feed / System Monitor。
- Intelligence Feed 占最大宽度。

平板端：

- Run Radar 和 Intelligence Feed 两栏。
- System Monitor 下移。

移动端：

- 单栏。
- Pulse strip 变成 2 列或 1 列。
- Run Radar、Feed、Monitor 顺序垂直排列。

## 实施阶段

### 阶段 1：结构重排

- 拆出 dashboard 业务组件。
- 将页面重排为 top command bar、pulse strip、三栏主体。
- 保留现有数据行为。

### 阶段 2：Intelligence Feed

- 增加 `All / Articles / Repos` filter。
- 重做 digest card 样式。
- 强化 summary、whyItMatters、howItWorks 的阅读层级。

### 阶段 3：System Monitor

- 改造 timeline、errors、metadata。
- 右侧深色 monitor panel。
- 保留空状态和错误状态。

### 阶段 4：视觉打磨和验证

- 优化色彩、spacing、字体层级。
- 检查移动端。
- 用本地浏览器预览桌面和移动视口。
- 运行 `pnpm test` 和 `pnpm build`。

## 验证标准

- 空状态页面不显得破碎。
- 有 run 但没有 digest 时，页面能解释原因。
- 有完整 digest 时，AI 内容是视觉主角。
- failed/partial_success 状态一眼可见。
- system monitor 不抢主内容注意力。
- `pnpm test` 通过。
- `pnpm build` 通过。

