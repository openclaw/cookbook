import type { RunResult } from "@openclaw/sdk";
import {
  createClient,
  optionalModel,
  readAgentId,
  readInput,
  readSessionKey,
  readTimeoutMs,
  type RunRecipeOptions,
} from "../_shared/config.js";
import { isDirectRun, runMain } from "../_shared/run-main.js";

export async function runAgentRecipe(options: RunRecipeOptions = {}): Promise<RunResult> {
  const agentId = readAgentId(options.agentId);
  const input = readInput(options.input);
  const sessionKey = readSessionKey(options.sessionKey);
  const model = optionalModel(options.model);
  const oc = createClient(options);
  try {
    const agent = await oc.agents.get(agentId);
    const run = await agent.run({
      input,
      sessionKey,
      timeoutMs: readTimeoutMs(options.timeoutMs, 60_000),
      ...model,
    });
    return await run.wait({ timeoutMs: readTimeoutMs(options.waitTimeoutMs, 120_000) });
  } finally {
    await oc.close();
  }
}

if (isDirectRun(import.meta.url)) {
  await runMain("run-agent", (input) => runAgentRecipe({ input }));
}
