# Cancel a Run

Start a run, cancel it by `runId`, then wait for the Gateway result. This is the
shape to use for UI stop buttons and automation time budgets.

```bash
OPENCLAW_CANCEL_AFTER_MS=1500 pnpm recipe:cancel-a-run "Keep working until cancelled"
```

The workspace shim acknowledges cancellation with `aborted` and always returns
`completed` from `wait()`. Use the final result from a live Gateway to check
whether cancellation took effect.
