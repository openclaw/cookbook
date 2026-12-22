import { execFile } from "node:child_process";
import { mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import { OpenClaw, Run, type OpenClawEvent } from "@openclaw/sdk";
import { runCodingAgentCli } from "../sdk/coding-agent-cli/src/index.js";

function pendingRun(client: OpenClaw) {
  const run = new Run(client, "hanging-run");
  const controller = new AbortController();
  run.events = async function* (): AsyncIterable<OpenClawEvent> {
    yield { version: 1, id: "start", ts: Date.now(), type: "run.started", runId: run.id, data: {} };
    if (!controller.signal.aborted) {
      await new Promise<void>((resolve) => {
        controller.signal.addEventListener("abort", () => resolve(), { once: true });
      });
    }
    yield {
      version: 1,
      id: "cancelled",
      ts: Date.now(),
      type: "run.cancelled",
      runId: run.id,
      data: {},
    };
  };
  run.wait = async () => ({
    runId: run.id,
    status: controller.signal.aborted ? "cancelled" : "completed",
  });
  const cancel = vi.spyOn(run, "cancel").mockImplementation(async () => {
    controller.abort();
    return { ok: true, status: "aborted", abortedRunId: run.id };
  });
  client.runs.create = async () => run;
  return { run, cancel };
}

function drive(client: OpenClaw, terminal = false) {
  const input = new PassThrough();
  const output = new PassThrough();
  Object.assign(output, { isTTY: terminal });
  let text = "";
  output.on("data", (chunk) => (text += String(chunk)));
  const done = runCodingAgentCli({ argv: [], input, output, client });
  const waitFor = (fragment: string) =>
    vi.waitFor(() => expect(text).toContain(fragment), { interval: 10, timeout: 2000 });
  return { input, done, waitFor, read: () => text };
}

describe("coding-agent-cli lifecycle", () => {
  it("applies command overrides to the next prompt and rejects concurrent prompts", async () => {
    const client = new OpenClaw();
    pendingRun(client);
    const create = vi.spyOn(client.runs, "create");
    const cli = drive(client);
    try {
      cli.input.write(" /model  sample \n/session shared\nfirst\nsecond\n");
      await cli.waitFor("A run is already active.");
      expect(create).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ input: "first", model: "sample", sessionKey: "shared" }),
      );
      cli.input.write("/cancel\n/model\n/session\n");
      await cli.waitFor("Usage: /session <key>");
      expect(cli.read()).toContain("Usage: /model <model>");
      await cli.waitFor('"status": "cancelled"');
      cli.input.write("/session --help\n/model --help\nagain\n");
      await vi.waitFor(() => expect(create).toHaveBeenCalledTimes(2));
      expect(create).toHaveBeenLastCalledWith(
        expect.objectContaining({ sessionKey: "shared", model: "sample" }),
      );
    } finally {
      cli.input.end();
      await cli.done;
    }
  });

  it("cancels an active run", async () => {
    const client = new OpenClaw();
    const { cancel } = pendingRun(client);
    const cli = drive(client);
    try {
      cli.input.write("keep working\n");
      await cli.waitFor("[run.started]");
      cli.input.write("/cancel\n");
      await cli.waitFor('"status": "cancelled"');
      expect(cli.read()).toContain("aborted");
      expect(cli.read()).not.toContain("No active run.");
      expect(cancel).toHaveBeenCalledOnce();
    } finally {
      cli.input.end();
      await cli.done;
    }
  });

  it.each(["/cancel", "/exit"])("retains %s during run creation", async (command) => {
    const client = new OpenClaw();
    const { run, cancel } = pendingRun(client);
    const close = vi.spyOn(client, "close");
    let finishCreate!: (run: Run) => void;
    const creating = new Promise<Run>((resolve) => {
      finishCreate = resolve;
    });
    const create = vi.spyOn(client.runs, "create").mockReturnValue(creating);
    const cli = drive(client);
    try {
      cli.input.write("keep working\n");
      await vi.waitFor(() => expect(create).toHaveBeenCalledOnce());
      cli.input.write(`${command}\n`);
      await new Promise((resolve) => setImmediate(resolve));
      expect(cli.read()).not.toContain("No active run.");
      expect(cancel).not.toHaveBeenCalled();
      finishCreate(run);
      await cli.waitFor('"status": "cancelled"');
      if (command === "/cancel") cli.input.write("/exit\n");
      await cli.done;
      expect(close).toHaveBeenCalledOnce();
    } finally {
      finishCreate(run);
      cli.input.end();
      await cli.done;
    }
  });

  it.each([
    ["/cancel", "/cancel\n"],
    ["/exit", "/exit\n"],
    ["Ctrl+C", "\x03"],
  ])("allows a retry after failed %s", async (label, command) => {
    const client = new OpenClaw();
    const { cancel } = pendingRun(client);
    cancel.mockRejectedValueOnce(new Error("synthetic abort failure"));
    const cli = drive(client, label === "Ctrl+C");
    try {
      cli.input.write("keep working\n");
      await cli.waitFor("[run.started]");
      cli.input.write(command);
      await cli.waitFor("Cancellation failed:");
      cli.input.write("/cancel\n");
      await cli.waitFor('"status": "cancelled"');
      expect(cancel).toHaveBeenCalledTimes(2);
    } finally {
      cli.input.end();
      await cli.done;
    }
  });

  it.each(["EOF", "Ctrl+C"])("closes the idle client on %s", async (signal) => {
    const client = new OpenClaw();
    const close = vi.spyOn(client, "close");
    const cli = drive(client, signal === "Ctrl+C");
    await cli.waitFor("openclaw>");
    if (signal === "Ctrl+C") cli.input.write("\x03");
    else cli.input.end();
    await cli.done;
    expect(close).toHaveBeenCalledOnce();
    if (signal === "Ctrl+C") cli.input.end();
  });

  it("cancels active work before closing at EOF", async () => {
    const client = new OpenClaw();
    const { cancel } = pendingRun(client);
    const close = vi.spyOn(client, "close");
    const cli = drive(client);
    cli.input.write("keep working\n");
    await cli.waitFor("[run.started]");
    cli.input.end();
    await cli.done;
    expect(cancel).toHaveBeenCalledBefore(close);
    expect(cli.read()).toContain('"status": "cancelled"');
  });
});

it("runs the CLI entrypoint through a symlink", async () => {
  const scratch = await mkdtemp(join(tmpdir(), "cookbook-cli-entry-"));
  try {
    const entry = join(scratch, "cli.ts");
    await symlink(
      fileURLToPath(new URL("../sdk/coding-agent-cli/src/index.ts", import.meta.url)),
      entry,
    );
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ["--import", "tsx", entry, "Synthetic smoke"],
      { timeout: 10_000 },
    );
    expect(stdout).toContain("[run.completed]");
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
