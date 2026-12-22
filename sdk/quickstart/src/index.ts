import { OpenClaw } from "@openclaw/sdk";
import { cliArguments, setting } from "./cli-options.js";
import { redactSensitiveOutput } from "./redact-sensitive-output.js";

async function main() {
  const { message, prompt } = cliArguments(
    process.argv.slice(2),
    "Usage: pnpm start [--help | --version] [--] [prompt]",
  );
  if (message !== undefined) {
    console.log(message);
    return;
  }
  const agentId = setting("OPENCLAW_AGENT_ID") ?? "main";
  const sessionKey = setting("OPENCLAW_SESSION_KEY") ?? "quickstart";
  const model = setting("OPENCLAW_MODEL");
  const oc = new OpenClaw({
    gateway: setting("OPENCLAW_GATEWAY") ?? "auto",
    token: process.env.OPENCLAW_TOKEN,
    password: process.env.OPENCLAW_PASSWORD,
  });
  try {
    const run = await oc.runs.create({
      input: prompt ?? "Explain this project in one paragraph.",
      agentId,
      sessionKey,
      timeoutMs: 60_000,
      ...(model ? { model } : {}),
    });

    for await (const event of run.events()) {
      if (event.type === "assistant.delta") {
        const delta = (event.data as { delta?: unknown }).delta;
        if (typeof delta === "string") {
          process.stdout.write(delta);
        }
      }
      if (
        event.type === "run.completed" ||
        event.type === "run.failed" ||
        event.type === "run.cancelled" ||
        event.type === "run.timed_out"
      ) {
        break;
      }
    }

    const result = await run.wait({ timeoutMs: 120_000 });
    process.stdout.write(`\n\n${JSON.stringify(redactSensitiveOutput(result), null, 2)}\n`);
  } finally {
    await oc.close();
  }
}
try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
