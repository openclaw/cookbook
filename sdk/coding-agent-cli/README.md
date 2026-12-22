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

Run `openclaw-agent --help` or `openclaw-agent --version` without starting a run.
Use `--` before a literal prompt such as `--help`. Omit optional Gateway, agent,
session and model environment variables instead of setting them to blank strings.

## Slash Commands

- `/help` prints commands.
- `/model <model>` sets a model override for future runs. Use `/model --reset` to clear it.
- `/session <key>` switches the session key. Use `/session cli` to return to the default.
- `/status` prints Gateway model/auth status.
- `/cancel` cancels the active run. Type it while events are still streaming.
- `/exit` or `/quit` cancels active work and exits.

Bare `/model` and `/session` print usage and leave the active selection unchanged.
Append `--help` to any slash command to show the command list without running it.

Cancellation requested during startup waits for the run handle. If cancellation
fails, the CLI reports the error and stays available for another `/cancel` or
`/exit`. Ctrl+C cancels while a run is active and exits when idle. Closing input
also attempts cancellation before closing the SDK client.

Structured JSON output masks session keys and credential-like fields, matching the
cookbook recipes. Streamed assistant text remains verbatim.
