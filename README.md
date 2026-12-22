# OpenClaw Cookbook

![OpenClaw Cookbook banner](docs/assets/readme-banner.jpg)

The six TypeScript [recipes](#recipes) each cover one SDK operation. The four
[starter apps](#sdk-examples) can be copied out of the workspace.

## Quick Start

Use the CI toolchain (Node.js 22.24.0 and the pnpm version in `package.json`).
Run these commands from the repository root.

```bash
pnpm install
pnpm check
pnpm recipe:custom-transport "test prompt"
```

The workspace resolves `@openclaw/sdk` to a [local shim](packages/openclaw-sdk-shim/src/index.ts).
It returns sample runs and provider status without contacting a Gateway. The
custom transport recipe shows the requests and responses in memory.

## Recipes

| Recipe                                         | Command                                                                 | What It Shows                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------ |
| [`run-an-agent`](recipes/run-an-agent)         | `pnpm recipe:run-agent "Summarize this repository"`                     | Start a run and wait for a stable SDK result envelope. |
| [`stream-events`](recipes/stream-events)       | `pnpm recipe:stream-events "Explain this branch"`                       | Subscribe to normalized SDK events for a run.          |
| [`cancel-a-run`](recipes/cancel-a-run)         | `OPENCLAW_CANCEL_AFTER_MS=1500 pnpm recipe:cancel-a-run "Keep working"` | Cancel active work by run id.                          |
| [`reuse-session`](recipes/reuse-session)       | `OPENCLAW_SESSION_KEY=cookbook-demo pnpm recipe:reuse-session`          | Create or reuse a session across multiple messages.    |
| [`model-status`](recipes/model-status)         | `pnpm recipe:model-status`                                              | Check configured model providers and auth status.      |
| [`custom-transport`](recipes/custom-transport) | `pnpm recipe:custom-transport "test prompt"`                            | Test SDK code with an in-memory transport.             |

The recipe manifest lives at [`recipes/manifest.json`](recipes/manifest.json).

## SDK Examples

| Example                                    | Type      | What It Demonstrates                                                |
| ------------------------------------------ | --------- | ------------------------------------------------------------------- |
| [`quickstart`](sdk/quickstart)             | Node app  | The smallest complete run, stream, wait flow.                       |
| [`coding-agent-cli`](sdk/coding-agent-cli) | CLI app   | One-shot and interactive terminal agent workflows.                  |
| [`agent-workbench`](sdk/agent-workbench)   | React app | A compact control room for runs, events, cancellation, and results. |
| [`run-board`](sdk/run-board)               | React app | Dashboard-style operator view grouped by run status.                |

Each SDK example has its own `package.json`, `README.md`, `tsconfig.json`, and
`check` script. Each starter uses the TypeScript compiler installed with its own
development dependencies. After copying a starter, replace `workspace:*` with a
resolvable `@openclaw/sdk` dependency, then run `pnpm install` and `pnpm check`.

## Recipe Wrapper Example

The [Node CLI](examples/node-cli) wraps the recipes. Use `--help` to list the commands.

```bash
pnpm example:node-cli --help
```

The wrapper, each subcommand, all six recipe scripts, and both terminal starters
support `--help` and `--version` without opening an SDK client. Put `--` before
a literal prompt containing a help or version flag.

## Connect To A Gateway

Live connections require a Gateway-capable SDK. The public `@openclaw/sdk`
package is still pending. Once available, use it in the copied starter and
configure the Gateway there. Changing the URL in this workspace still uses the shim.

### Environment Variables

| Name                          | Purpose                                                             |
| ----------------------------- | ------------------------------------------------------------------- |
| `OPENCLAW_GATEWAY`            | Gateway URL, or `auto` for local discovery.                         |
| `OPENCLAW_TOKEN`              | Bearer token for protected Gateways.                                |
| `OPENCLAW_PASSWORD`           | Password for protected Gateways.                                    |
| `OPENCLAW_AGENT_ID`           | Agent id used by recipes. Defaults to `main`.                       |
| `OPENCLAW_SESSION_KEY`        | Session key for recipes that reuse a conversation.                  |
| `OPENCLAW_MODEL`              | Optional model override, such as `openrouter/deepseek/deepseek-r1`. |
| `OPENCLAW_CANCEL_AFTER_MS`    | Delay before the cancellation recipe calls `run.cancel()`.          |
| `OPENCLAW_MODEL_STATUS_PROBE` | Set to `1` to let the model-status recipe request provider probes.  |

Omit a setting to use its default. Empty or whitespace-only Gateway, agent,
session, model, cancellation delay and probe settings are errors when used.
Set the probe flag to `0` or `1`. Cancellation delays are whole milliseconds
from 0 to 2147483647. The terminal starters also reject blank prompt arguments.

## Development

`pnpm check` runs the following checks in CI order.

```bash
pnpm format:check
pnpm typecheck
pnpm lint
pnpm test
pnpm docs:check
pnpm examples:check
pnpm examples:smoke
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for adding recipes and starters.

## Releases

See [RELEASING.md](RELEASING.md) for signed source releases and verification.

## License

MIT. See [`LICENSE`](LICENSE).
