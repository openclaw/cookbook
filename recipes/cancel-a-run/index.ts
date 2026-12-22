import type { RunResult } from "@openclaw/sdk";
import {
  createClient,
  optionalModel,
  readAgentId,
  readInput,
  readSessionKey,
  readTimeoutMs,
  setting,
  type RunRecipeOptions,
} from "../_shared/config.js";
import { isDirectRun, runMain } from "../_shared/run-main.js";

export type CancelRunRecipeResult = {
  runId: string;
  cancelResponse: unknown;
  result: RunResult;
};

export async function cancelRunRecipe(
  options: RunRecipeOptions & { cancelAfterMs?: number } = {},
): Promise<CancelRunRecipeResult> {
  const cancelAfterMs =
    options.cancelAfterMs ?? Number(setting("OPENCLAW_CANCEL_AFTER_MS") ?? "1000");
  if (!Number.isInteger(cancelAfterMs) || cancelAfterMs < 0 || cancelAfterMs > 2_147_483_647) {
    throw new Error("OPENCLAW_CANCEL_AFTER_MS must be an integer from 0 to 2147483647");
  }
  const oc = createClient(options);
  try {
    const run = await oc.runs.create({
      input: readInput(options.input),
      agentId: readAgentId(options.agentId),
      sessionKey: readSessionKey(options.sessionKey),
      timeoutMs: readTimeoutMs(options.timeoutMs, 300_000),
      ...optionalModel(options.model),
    });
    await new Promise((resolve) => setTimeout(resolve, cancelAfterMs));
    const cancelResponse = await run.cancel();
    const result = await run.wait({ timeoutMs: readTimeoutMs(options.waitTimeoutMs, 30_000) });
    return { runId: run.id, cancelResponse, result };
  } finally {
    await oc.close();
  }
}

if (isDirectRun(import.meta.url)) {
  await runMain("cancel-a-run", (input) => cancelRunRecipe({ input }));
}
