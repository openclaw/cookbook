#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { createInterface } from "node:readline";
import { stdin as defaultInput, stdout as defaultOutput } from "node:process";
import { pathToFileURL } from "node:url";
import { OpenClaw, type Run } from "@openclaw/sdk";
import { cliArguments, setting } from "./cli-options.js";
import { redactSensitiveOutput } from "./redact-sensitive-output.js";

const help = `Usage: openclaw-agent [--help | --version] [--] [prompt]

Commands:
  /help             Show commands
  /model <model>    Set model override (use --reset to clear)
  /session <key>    Switch session key
  /status           Print model/auth status
  /cancel           Cancel the active run
  /exit, /quit      Exit
`;

export type CodingAgentCliOptions = {
  argv?: string[];
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
  client?: OpenClaw;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function formatResult(value: unknown): string {
  return JSON.stringify(redactSensitiveOutput(value), null, 2) + "\n";
}

function isDirectRun(metaUrl: string): boolean {
  const entry = process.argv[1];
  return entry ? metaUrl === pathToFileURL(realpathSync(entry)).href : false;
}

export async function runCodingAgentCli(options: CodingAgentCliOptions = {}): Promise<void> {
  const input = options.input ?? defaultInput;
  const output = options.output ?? defaultOutput;
  const argv = options.argv ?? process.argv.slice(2);

  const { message, prompt } = cliArguments(argv, help);
  if (message !== undefined) {
    output.write(`${message}\n`);
    return;
  }
  const agentId = setting("OPENCLAW_AGENT_ID") ?? "main";
  let sessionKey = setting("OPENCLAW_SESSION_KEY") ?? "cli";
  let model = setting("OPENCLAW_MODEL");
  const oc =
    options.client ??
    new OpenClaw({
      gateway: setting("OPENCLAW_GATEWAY") ?? "auto",
      token: process.env.OPENCLAW_TOKEN,
      password: process.env.OPENCLAW_PASSWORD,
    });

  let runCreated: Promise<Run> | null = null;
  let inFlight: Promise<void> | null = null;
  let cancellation: Promise<boolean> | null = null;

  async function cancelActiveRun(announceIdle = true): Promise<boolean> {
    const created = runCreated;
    if (!created) {
      if (announceIdle) output.write("No active run.\n");
      return true;
    }
    if (!cancellation) {
      // Await the handle so cancellation requested during startup is retained.
      cancellation = (async () => {
        const run = await created;
        output.write(formatResult(await run.cancel()));
        return true;
      })().catch((error: unknown) => {
        if (runCreated === created) cancellation = null;
        output.write(`Cancellation failed: ${errorMessage(error)}. Try /cancel again.\n`);
        return false;
      });
    }
    return cancellation;
  }

  async function sendPrompt(prompt: string): Promise<void> {
    try {
      runCreated = oc.runs.create({
        input: prompt,
        agentId,
        sessionKey,
        timeoutMs: 300_000,
        ...(model ? { model } : {}),
      });
      const run = await runCreated;
      for await (const event of run.events()) {
        if (event.type === "assistant.delta") {
          const delta = (event.data as { delta?: unknown }).delta;
          if (typeof delta === "string") {
            output.write(delta);
          }
        }
        if (event.type.startsWith("run.")) {
          output.write(`\n[${event.type}]`);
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
      output.write(`\n${formatResult(result)}`);
    } finally {
      runCreated = null;
      cancellation = null;
    }
  }

  async function runCommand(line: string): Promise<boolean> {
    const [command, ...rest] = line.split(/\s+/);
    if (rest.includes("--help") || rest.includes("-h")) {
      output.write(help);
      return true;
    }
    if ((command === "/model" || command === "/session") && !rest.length) {
      output.write(`Usage: ${command} ${command === "/model" ? "<model>" : "<key>"}\n`);
      return true;
    }
    switch (command) {
      case "/help":
        output.write(help);
        return true;
      case "/model":
        model = rest.join(" ") === "--reset" ? undefined : rest.join(" ");
        output.write(`model=${model ?? "default"}\n`);
        return true;
      case "/session":
        sessionKey = rest.join(" ");
        output.write("Session updated.\n");
        return true;
      case "/status":
        output.write(formatResult(await oc.models.status({ probe: false })));
        return true;
      case "/cancel":
        await cancelActiveRun();
        return true;
      case "/exit":
      case "/quit":
        return !(await cancelActiveRun(false));
      default:
        output.write("Unknown command. Type /help.\n");
        return true;
    }
  }

  try {
    if (prompt) {
      await sendPrompt(prompt);
      return;
    }
    output.write(`${help}\n`);
    const rl = createInterface({ input, output });
    rl.setPrompt("openclaw> ");
    rl.on("SIGINT", () => {
      if (inFlight) {
        void cancelActiveRun();
      } else {
        rl.close();
      }
    });
    try {
      rl.prompt();
      // The iterator settles on EOF and idle Ctrl+C, unlike a pending question().
      for await (const line of rl) {
        const trimmed = line.trim();
        if (trimmed.startsWith("/")) {
          try {
            if (!(await runCommand(trimmed))) break;
          } catch (error) {
            output.write(`${errorMessage(error)}\n`);
          }
        } else if (trimmed && inFlight) {
          output.write("A run is already active. Type /cancel to stop it.\n");
        } else if (trimmed) {
          inFlight = sendPrompt(trimmed)
            .catch((error: unknown) => {
              output.write(`\n${errorMessage(error)}\n`);
            })
            .finally(() => {
              inFlight = null;
            });
        }
        rl.prompt();
      }
    } finally {
      rl.close();
      if (inFlight && (await cancelActiveRun(false))) await inFlight;
    }
  } finally {
    await oc.close();
  }
}

if (isDirectRun(import.meta.url)) {
  try {
    await runCodingAgentCli();
  } catch (error) {
    console.error(errorMessage(error));
    process.exitCode = 1;
  }
}
