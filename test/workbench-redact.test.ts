import { describe, expect, it } from "vitest";
import { OpenClaw } from "@openclaw/sdk";
import { formatRunResultJson } from "../sdk/agent-workbench/src/format-run-result-json.js";

const LEAKED_SESSION_KEY = "leaked-session-key-f003";
const LEAKED_TOKEN = "tok-live-f003";
const LEAKED_PASSWORD = "p@ss-f003";

const SAMPLE = {
  runId: "run_workbench",
  status: "completed",
  sessionKey: LEAKED_SESSION_KEY,
  token: LEAKED_TOKEN,
  password: LEAKED_PASSWORD,
  raw: { apiKey: "sk-live-f003", count: 1 },
};

describe("agent workbench result JSON", () => {
  it("omits sessionKey, token, and password from rendered result JSON", () => {
    const json = formatRunResultJson(SAMPLE);

    expect(json).toMatch(/"sessionKey": "\[REDACTED\]"/);
    expect(json).toMatch(/"token": "\[REDACTED\]"/);
    expect(json).toMatch(/"password": "\[REDACTED\]"/);
    expect(json).not.toContain(LEAKED_SESSION_KEY);
    expect(json).not.toContain(LEAKED_TOKEN);
    expect(json).not.toContain(LEAKED_PASSWORD);
    expect(json).not.toContain("sk-live-f003");
  });

  it("redacts sessionKey from a workbench wait() result", async () => {
    const oc = new OpenClaw();
    const run = await oc.runs.create({
      input: "Cookbook smoke",
      sessionKey: LEAKED_SESSION_KEY,
    });
    const json = formatRunResultJson(await run.wait());
    await oc.close();

    expect(json).toMatch(/"sessionKey": "\[REDACTED\]"/);
    expect(json).not.toContain(LEAKED_SESSION_KEY);
  });
});
