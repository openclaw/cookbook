import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function isDirectRun(metaUrl: string): boolean {
  const entry = process.argv[1];
  return entry ? metaUrl === pathToFileURL(entry).href : false;
}

export function parseArguments(args: string[], usage: string) {
  const end = args.indexOf("--");
  const flags = end < 0 ? args : args.slice(0, end);
  if (flags.includes("--help") || flags.includes("-h")) return { message: usage };
  if (flags.includes("--version") || flags.includes("-V")) {
    const manifest = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    );
    return { message: String(manifest.version) };
  }
  const words = end < 0 ? args : [...flags, ...args.slice(end + 1)];
  const input = words.length ? words.join(" ") : undefined;
  if (input !== undefined && !input.trim()) throw new Error("Prompt must not be blank");
  return { input };
}

export async function runMain(
  command: string,
  action: (input?: string) => Promise<unknown>,
): Promise<void> {
  try {
    const usage = `Usage: pnpm recipe:${command} [--help | --version]${command === "model-status" ? "" : " [--] [prompt]"}`;
    const { message, input } = parseArguments(process.argv.slice(2), usage);
    if (message !== undefined) {
      console.log(message);
      return;
    }
    const result = await action(input);
    if (result !== undefined) {
      console.log(JSON.stringify(redactSensitiveOutput(result), null, 2));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  }
}

export function redactSensitiveOutput(value: unknown, seen = new WeakSet<object>()): unknown {
  if (value && typeof value === "object") {
    if (seen.has(value)) {
      return "[Circular]";
    }
    seen.add(value);
    if (Array.isArray(value)) {
      return value.map((entry) => redactSensitiveOutput(entry, seen));
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        isSensitiveKey(key) ? "[REDACTED]" : redactSensitiveOutput(entry, seen),
      ]),
    );
  }
  return value;
}

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase();
  return (
    normalized.includes("token") ||
    normalized.includes("password") ||
    normalized.includes("secret") ||
    normalized.includes("authorization") ||
    normalized.endsWith("key")
  );
}
