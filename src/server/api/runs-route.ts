import { NextResponse } from "next/server";
import { getRunStore } from "@/src/server/runs/run-store-singleton";
import type { RunStore } from "@/src/server/runs/types";

type RunsRouteDependencies = {
  runStore?: RunStore;
};

export function createRunsRoute({
  runStore = getRunStore(),
}: RunsRouteDependencies = {}) {
  return async function handleRuns(request: Request) {
    const url = new URL(request.url);
    const limit = Number(url.searchParams.get("limit") ?? "20");
    const runs = await runStore.listRecentRuns(Number.isFinite(limit) ? limit : 20);

    return NextResponse.json({
      ok: true,
      runs,
    });
  };
}

export function createRunDetailRoute({
  runStore = getRunStore(),
}: RunsRouteDependencies = {}) {
  return async function handleRunDetail(
    _request: Request,
    context: { params: Promise<{ runId: string }> },
  ) {
    const { runId } = await context.params;
    const result = await runStore.getRun(runId);

    if (!result) {
      return NextResponse.json(
        {
          ok: false,
          error: "Run not found",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      ...result,
    });
  };
}
