import { describe, expect, it } from "vitest";
import { redactSensitiveOutput as recipe } from "../recipes/_shared/run-main.js";
import { redactSensitiveOutput as workbench } from "../sdk/agent-workbench/src/redact-sensitive-output.js";
import { redactSensitiveOutput as codingAgent } from "../sdk/coding-agent-cli/src/redact-sensitive-output.js";
import { redactSensitiveOutput as quickstart } from "../sdk/quickstart/src/redact-sensitive-output.js";

describe.each(Object.entries({ recipe, workbench, codingAgent, quickstart }))(
  "%s output",
  (_, redact) => {
    it("masks sensitive names at every depth and preserves ordinary fields", () => {
      expect(
        redact({
          sessionKey: "cookbook-demo",
          nested: { token: "demo", password: "demo", Authorization: "demo", ok: true },
          raw: [{ apiKey: "demo", clientSecret: "demo", count: 1 }],
        }),
      ).toEqual({
        sessionKey: "[REDACTED]",
        nested: {
          token: "[REDACTED]",
          password: "[REDACTED]",
          Authorization: "[REDACTED]",
          ok: true,
        },
        raw: [{ apiKey: "[REDACTED]", clientSecret: "[REDACTED]", count: 1 }],
      });
    });

    it("serializes cyclic arrays while retaining nested redaction", () => {
      const value: unknown[] = [{ token: "synthetic-secret", text: "visible" }];
      value.push(value);
      expect(JSON.stringify(redact(value))).toBe(
        '[{"token":"[REDACTED]","text":"visible"},"[Circular]"]',
      );
    });
  },
);
