# Agent Workbench

Set a prompt, model and session, then start a run to see streamed text,
events and the final result.

## Getting Started

```bash
pnpm install
pnpm dev
```

Open the Vite URL and select **Run**. In this workspace the SDK shim returns
sample responses offline, even if you change the Gateway field.

Gateway, agent, session and prompt must contain text. Leave the optional model field empty to use the agent default.

If the request fails, Run controls shows an alert without raw provider errors.
After the SDK client closes, retry or select **Reset** to clear the alert.

The Result panel follows the cookbook's existing field-name redaction convention:
JSON fields whose names contain `token`, `password`, `secret`, or `authorization`,
or end in `key`, are masked case-insensitively. This also masks non-secret fields
such as `tokenCount`; it does not detect secrets in other fields or inside text.
Session controls and streamed assistant text remain visible, so this does not
sanitize an entire screenshot or recording.
