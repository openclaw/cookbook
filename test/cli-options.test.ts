import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { expect, it } from "vitest";
import { cancelRunRecipe } from "../recipes/cancel-a-run/index.js";
import { modelStatusRecipe } from "../recipes/model-status/index.js";
import { runAgentRecipe } from "../recipes/run-an-agent/index.js";
import { reuseSessionRecipe } from "../recipes/reuse-session/index.js";
import { streamEventsRecipe } from "../recipes/stream-events/index.js";

const exec = promisify(execFile);
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const wrapper = "examples/node-cli/src/index.ts";
const commands = ["run", "stream", "cancel", "session", "models"];
const recipes = [
  "run-an-agent",
  "stream-events",
  "cancel-a-run",
  "reuse-session",
  "model-status",
  "custom-transport",
];
const entrypoints = [
  [wrapper],
  ...commands.map((command) => [wrapper, command]),
  ...recipes.map((recipe) => [`recipes/${recipe}/index.ts`]),
  ["sdk/coding-agent-cli/src/index.ts"],
  ["sdk/quickstart/src/index.ts"],
];

it("prints only help and version even with bad configuration", async () => {
  for (const entry of entrypoints) {
    for (const flag of ["--help", "--version"]) {
      const { stdout, stderr } = await exec(process.execPath, ["--import", "tsx", ...entry, flag], {
        env: { ...process.env, OPENCLAW_GATEWAY: " ", OPENCLAW_SESSION_KEY: " " },
        timeout: 5000,
      });
      expect(stderr).toBe("");
      if (flag === "--help") {
        expect(stdout).toMatch(/^Usage:/);
        expect(stdout).not.toMatch(/runId|providers|run\.started/);
      } else {
        expect(stdout.trim()).toBe(version);
      }
    }
  }
}, 60000);

it.each(["", " \t "])("rejects blank recipe targets %j", async (value) => {
  for (const options of [
    { agentId: value },
    { sessionKey: value },
    { gateway: value },
    { model: value },
  ]) {
    await expect(runAgentRecipe(options)).rejects.toThrow(/must not be blank/);
    await expect(streamEventsRecipe(options)).rejects.toThrow(/must not be blank/);
    await expect(cancelRunRecipe({ ...options, cancelAfterMs: 0 })).rejects.toThrow(
      /must not be blank/,
    );
    await expect(reuseSessionRecipe(options)).rejects.toThrow(/must not be blank/);
  }
  await expect(modelStatusRecipe({ gateway: value })).rejects.toThrow(/must not be blank/);
});
