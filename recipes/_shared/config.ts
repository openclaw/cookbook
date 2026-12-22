import { OpenClaw } from "@openclaw/sdk";

export type CookbookConnectionOptions = {
  gateway?: string;
  token?: string;
  password?: string;
};

export type RunRecipeOptions = CookbookConnectionOptions & {
  agentId?: string;
  input?: string;
  model?: string;
  sessionKey?: string;
  timeoutMs?: number;
  waitTimeoutMs?: number;
};

export function setting(name: string, override?: string): string | undefined {
  const value = override ?? process.env[name];
  if (value !== undefined && !value.trim()) throw new Error(`${name} must not be blank`);
  return value;
}

export function createClient(options: CookbookConnectionOptions = {}): OpenClaw {
  return new OpenClaw({
    gateway: setting("OPENCLAW_GATEWAY", options.gateway) ?? "auto",
    token: options.token ?? process.env.OPENCLAW_TOKEN,
    password: options.password ?? process.env.OPENCLAW_PASSWORD,
  });
}

export function readAgentId(agentId?: string): string {
  return setting("OPENCLAW_AGENT_ID", agentId) ?? "main";
}

export function readInput(input?: string): string {
  if (input !== undefined && !input.trim()) throw new Error("Prompt must not be blank");
  return input ?? "Say hello from the OpenClaw SDK cookbook.";
}

export function readSessionKey(sessionKey?: string): string {
  return setting("OPENCLAW_SESSION_KEY", sessionKey) ?? "cookbook";
}

export function readTimeoutMs(value: number | undefined, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  return fallback;
}

export function optionalModel(model?: string): { model?: string } {
  const resolved = setting("OPENCLAW_MODEL", model);
  return resolved ? { model: resolved } : {};
}
