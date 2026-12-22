import { readFileSync } from "node:fs";

// Keep this helper with each starter so a copied project has no workspace imports.
export function cliArguments(args: string[], usage: string) {
  const end = args.indexOf("--");
  const flags = end < 0 ? args : args.slice(0, end);
  if (flags.includes("--help") || flags.includes("-h")) return { message: usage };
  if (flags.includes("--version") || flags.includes("-V")) {
    const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    return { message: String(manifest.version) };
  }
  const words = end < 0 ? args : [...flags, ...args.slice(end + 1)];
  const prompt = words.length ? words.join(" ") : undefined;
  if (prompt !== undefined && !prompt.trim()) throw new Error("Prompt must not be blank");
  return { prompt };
}

export function setting(name: string): string | undefined {
  const value = process.env[name];
  if (value !== undefined && !value.trim()) throw new Error(`${name} must not be blank`);
  return value;
}
