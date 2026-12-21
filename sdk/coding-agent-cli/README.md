# Coding Agent CLI

Pass a prompt for a single run or omit it for an interactive shell.
In this workspace, the SDK shim returns sample responses offline.

## Getting Started

```bash
pnpm install
pnpm dev "Explain this project"
```

Start interactive mode:

```bash
pnpm dev
```

## Slash Commands

- `/help` prints commands.
- `/model <model>` sets a model override for future runs.
- `/session <key>` switches the session key.
- `/status` prints Gateway model/auth status.
- `/cancel` cancels the active run. Type it while events are still streaming.
- `/exit` or `/quit` cancels active work and exits.

Cancellation requested during startup waits for the run handle. If cancellation
fails, the CLI reports the error and stays available for another `/cancel` or
`/exit`. Ctrl+C cancels while a run is active and exits when idle. Closing input
also attempts cancellation before closing the SDK client.

Structured JSON output masks session keys and credential-like fields, matching the
cookbook recipes. Streamed assistant text remains verbatim.
