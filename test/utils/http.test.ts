import { describe, expect, it, vi } from "vitest";
import { fetchJson } from "@/src/server/utils/http";

describe("fetchJson", () => {
  it("returns parsed JSON for successful responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ ok: true }),
      })),
    );

    await expect(fetchJson("https://example.com")).resolves.toEqual({ ok: true });
    vi.unstubAllGlobals();
  });

  it("throws for failed responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 500,
        statusText: "Server Error",
      })),
    );

    await expect(fetchJson("https://example.com")).rejects.toThrow(
      "Request failed: 500 Server Error",
    );
    vi.unstubAllGlobals();
  });
});
