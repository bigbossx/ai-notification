# Run History Dashboard 设计

## 背景

当前系统已经有：

- `/api/cron/daily-digest`：异步接受日报任务。
- `/api/runs`：返回最近 runs。
- `/api/runs/:runId`：返回单次 run 和 events。
- `RunStore` / `RunEvent`：后续数据库替换点。

但用户现在只能通过 curl 查看 JSON，不利于日常观察系统运行状态。

## 目标

实现一个最小可用首页 dashboard，让用户打开项目首页就能看到日报系统运行历史和事件状态。

首页需要展示：

- 最近 runs 列表。
- 每次 run 的状态、触发方式、runKey、创建时间、耗时。
- selected articles/repositories 数量。
- notification 状态。
- 错误数量。
- 选中某个 run 后展示事件流。
- 事件详情包括 stage、status、message、createdAt。

## 非目标

- 不接数据库。
- 不做登录和权限系统。
- 不做复杂筛选、搜索、分页。
- 不做图表。
- 不做实时 websocket 更新。

## 用户体验

首页是一个运维型 dashboard，不做营销落地页。

布局：

- 顶部：项目名、当前说明、刷新按钮。
- 主体：左侧 runs 列表，右侧 selected run 的详情和事件流。
- 空状态：提示还没有 run，可以手动触发 `/api/cron/daily-digest`。
- 错误状态：展示 API 请求失败原因。

视觉风格：

- 简洁、密度适中，适合频繁查看。
- 状态使用 badge 表达：
  - `accepted`
  - `running`
  - `success`
  - `partial_success`
  - `failed`
- 事件用紧凑列表展示，不使用复杂卡片嵌套。

## 技术设计

使用 Next.js App Router 首页：

```txt
app/page.tsx
app/globals.css
```

为了避免首页直接 import server store，首页通过 HTTP API 读取：

```txt
GET /api/runs
GET /api/runs/:runId
```

这样后续 `RunStore` 换成数据库时，页面无需重构。

## 数据类型

新增前端 API 类型：

```txt
src/app/runs/types.ts
```

或直接复用 server `RunRecord` / `RunEvent` type。

考虑到当前是同仓库全栈 TypeScript，MVP 可复用 server type，但 UI 不应该直接操作 store。

## 状态刷新

MVP 使用手动刷新：

- 点击刷新按钮重新请求 `/api/runs`。
- 选中 run 后请求 `/api/runs/:runId`。

后续可扩展：

- polling。
- server action。
- websocket/SSE。

## 验证

需要覆盖：

- 页面 build 通过。
- API mock 下页面能渲染空状态。
- API mock 下页面能渲染 runs 列表和事件详情。

如果页面测试成本过高，至少保留纯函数测试：

- 状态 badge 文案。
- 时间/耗时格式化。
- run summary 显示逻辑。

## 后续扩展

数据库阶段之后，dashboard 可继续扩展：

- 历史分页。
- run 搜索。
- 错误筛选。
- 邮件内容预览。
- 重新触发某次 run。
- force trigger。
- 配置页面。
