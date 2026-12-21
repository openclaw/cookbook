import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, it } from "vitest";

it.each(["coding-agent-cli", "quickstart"])(
  "redacts sessionKey in %s output",
  async (starter) => {
    const sessionKey = "synthetic-private-session";
    const { stdout } = await promisify(execFile)(
      "pnpm",
      [
        "--filter",
        `@openclaw/cookbook-${starter}`,
        "exec",
        "tsx",
        "src/index.ts",
        "Cookbook smoke",
      ],
      { env: { ...process.env, OPENCLAW_SESSION_KEY: sessionKey }, timeout: 20_000 },
    );

    expect(stdout).toContain('"sessionKey": "[REDACTED]"');
    expect(stdout).not.toContain(sessionKey);
  },
  25_000,
);
