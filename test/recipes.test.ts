import { describe, expect, it } from "vitest";
import { cancelRunRecipe } from "../recipes/cancel-a-run/index.js";
import { customTransportRecipe } from "../recipes/custom-transport/index.js";
import { modelStatusRecipe } from "../recipes/model-status/index.js";
import { reuseSessionRecipe } from "../recipes/reuse-session/index.js";
import { runAgentRecipe } from "../recipes/run-an-agent/index.js";
import { streamEventsRecipe } from "../recipes/stream-events/index.js";

describe("cookbook recipes", () => {
  it("runs an agent and returns a completed result", async () => {
    await expect(runAgentRecipe({ input: "hello" })).resolves.toMatchObject({
      runId: expect.any(String),
      status: "completed",
    });
  });

  it("streams normalized events through a terminal event", async () => {
    const events = await streamEventsRecipe({ input: "stream" });
    const runId = events[0]?.runId;
    expect(runId).toBeTruthy();
    expect(events).toEqual([
      { type: "run.started", runId },
      { type: "assistant.delta", runId },
      { type: "run.completed", runId },
    ]);
  });

  it("cancels a run", async () => {
    const { runId, cancelResponse, result } = await cancelRunRecipe({
      input: "cancel",
      cancelAfterMs: 0,
    });
    expect(runId).toBeTruthy();
    expect(cancelResponse).toMatchObject({ ok: true, status: "aborted", abortedRunId: runId });
    expect(result).toMatchObject({ runId, status: "completed" });
  });

  it("reuses a session for multiple messages", async () => {
    const result = await reuseSessionRecipe({ sessionKey: "recipe-test" });

    expect(result.sessionKey).toBe("recipe-test");
    expect(result.results).toHaveLength(2);
    for (const entry of result.results) {
      expect(entry).toMatchObject({ sessionKey: result.sessionKey, status: "completed" });
    }
  });

  it("reads model status", async () => {
    await expect(modelStatusRecipe()).resolves.toMatchObject({
      providers: expect.arrayContaining([
        expect.objectContaining({ id: "openai", authenticated: true }),
        expect.objectContaining({ id: "openrouter", authenticated: false }),
      ]),
    });
  });

  it("runs against a custom transport", async () => {
    const result = await customTransportRecipe("transport");

    expect(result.runId).toBe("cookbook-run");
    expect(result.calls).toMatchObject([
      { method: "agent", params: { input: "transport" }, options: { expectFinal: false } },
      { method: "agent.wait", params: { runId: result.runId } },
    ]);
  });
});
