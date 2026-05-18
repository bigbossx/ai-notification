import { InMemoryRunStore } from "@/src/server/runs/in-memory-run-store";
import type { RunStore } from "@/src/server/runs/types";

const globalForRunStore = globalThis as typeof globalThis & {
  aiNotificationRunStore?: RunStore;
};

export function getRunStore(): RunStore {
  globalForRunStore.aiNotificationRunStore ??= new InMemoryRunStore();

  return globalForRunStore.aiNotificationRunStore;
}
