import { describe, it, expect, vi, beforeEach } from "vitest";
import { enqueue, hasPendingOps, removeByTempSession, syncQueue } from "../offlineQueue";

describe("offlineQueue", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("enqueues and removes operations by tempSessionId", async () => {
    expect(hasPendingOps()).toBe(false);
    await enqueue("create-session", { name: "Push" }, "OFFLINE_1");
    await enqueue("add-set", { workoutSessionId: "OFFLINE_1", reps: 8 }, "OFFLINE_1");
    expect(hasPendingOps()).toBe(true);

    await removeByTempSession("OFFLINE_1");
    expect(hasPendingOps()).toBe(false);
  });

  it("resolves OFFLINE_* temp IDs across create-session, add-set and complete-session", async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? "{}"));
        calls.push({ url, body });
        if (url === "/api/workouts" && body.action === "create") {
          return new Response(JSON.stringify({ id: "real-session-99" }), { status: 200 });
        }
        if (url === "/api/workouts/sets") {
          return new Response(JSON.stringify({ id: "set-1" }), { status: 200 });
        }
        return new Response(JSON.stringify({ analysis: "Diagnóstico OK" }), { status: 200 });
      })
    );

    await enqueue("create-session", { action: "create", name: "Pull" }, "OFFLINE_42");
    await enqueue("add-set", { workoutSessionId: "OFFLINE_42", reps: 10 }, "OFFLINE_42");
    await enqueue("complete-session", { action: "complete", sessionId: "OFFLINE_42" }, "OFFLINE_42");

    const res = await syncQueue();
    expect(res).toEqual({ synced: 3, failed: 0, analysis: "Diagnóstico OK" });
    expect(hasPendingOps()).toBe(false);
    expect(calls[1].body.workoutSessionId).toBe("real-session-99");
    expect(calls[2].body.sessionId).toBe("real-session-99");
  });

  it("retains failed operations in queue when network fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("error", { status: 503 }))
    );

    await enqueue("create-session", { action: "create", name: "Legs" }, "OFFLINE_7");
    const res = await syncQueue();
    expect(res.synced).toBe(0);
    expect(res.failed).toBe(1);
    expect(hasPendingOps()).toBe(true);
  });
});
