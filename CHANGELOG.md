# Changelog

## Unreleased

- Update Vite to 8.4.5 across the example apps for CSS hot reload and build license-file fixes.

- Schedule weekly dependency updates with the existing two-day npm cooldown and a seven-day cooldown for GitHub Actions.

## 0.1.4 - 2026-12-22

**Highlights:** The Coding Agent CLI now confirms `/session` changes without printing the session key.

Versions 0.1.0 through 0.1.3 printed the key in that confirmation, so anyone with access to shared terminal logs could read it. Redact session keys before sharing older logs.

- Print help and version information without starting SDK work in recipes, the Node wrapper and the terminal starters. Reject blank targets and preserve interactive selections on missing arguments. Session changes no longer echo the key.
- Use `--` before a literal prompt containing `--help` or `--version`.
- Reject blank Workbench targets before submitting a run. Leave the model field empty to use the agent default.
- Move the workspace and copied starters to pnpm 12.30.1. Keep esbuild install scripts disabled and use the installed compiler for the two terminal development commands.

## 0.1.3 - 2026-12-21

**Highlights:** All four starters now build outside the Cookbook workspace, and the installed `openclaw-agent` command runs directly on Unix.

- Build copied starters with their declared TypeScript compiler and let installed `openclaw-agent` commands run directly on Unix.
- Update TypeScript, Vite, React tooling, icons, and the test and lint tools used by the starters and recipes.
- Clarify which examples run offline and use the same local SDK in the recipes and their tests.

## 0.1.2 - 2026-12-05

**Highlights:** Recover cleanly from Agent Workbench run failures, preserve starter prompts and sensitive-output masking, and update dependencies with code-injection and path-traversal security fixes.

- Show a safe, accessible Agent Workbench alert when a run request fails, restore the controls after cleanup, and clear the alert on retry or reset. Thanks @embrace897. #26
- Handle circular arrays in recipe and starter-app output redaction without losing sensitive-field masking. Thanks @embrace897.
- Update Vitest to its patched release to address mocker code-injection and path-traversal advisories.

- Preserve prompt text in documented pnpm recipe commands and starter smoke scripts by removing forwarded argument separators. Thanks @embrace897.

- Refresh eligible icon, lint, and test dependencies while retaining the two-day maturity window and security overrides; add DOM regression coverage for Workbench failure and recovery.
- Refresh Vite, React tooling, icons, formatting and lint packages, and Vitest 5; retain the two-day dependency cooldown and existing security overrides.
- Refresh React, Vite, starter icons, type definitions, and lint tooling within the supported versions and dependency cooldown.
- Pin the source-release workflow to a reviewed revision that verifies existing release contents before retrying.
- Stage weekly and PR CodeQL workflow coverage for Actions and JavaScript/TypeScript, with manual scans and native caching, for the managed security-setup cutover.

## 0.1.1 - 2026-10-16

**Highlights:** Updated starter dependencies and development tooling, including fixes for prototype-pollution and denial-of-service security advisories.

- Refresh React/Vite, starter types, icons, and development tooling; update transitive tinypool and source-map-js dependencies to fix prototype-pollution and denial-of-service advisories.

## 0.1.0 - 2026-09-14

**Highlights:** Six runnable SDK recipes and four copyable starter apps, with responsive terminal cancellation and sensitive-field redaction in CLI and Workbench Result JSON output.

- Add standalone Quickstart, Coding Agent CLI, Agent Workbench, and Run Board examples for terminal apps, agent control, and run monitoring.
- Add focused recipes for starting runs, streaming events, cancelling work, reusing sessions, checking models, and using an in-memory transport.
- Add a Node CLI recipe wrapper, recipe manifests, contribution guidance, and checks for documentation and all starter examples.
- Keep the coding-agent CLI responsive for cancellation, including startup, retry, terminal shutdown, and symlinked entrypoints; thanks @SebTardif.
- Redact sensitive fields from Quickstart and Coding Agent CLI result, status, and cancellation JSON; thanks @SebTardif.
- Apply the cookbook field-name redaction convention to Agent Workbench Result JSON while preserving session controls and assistant text; thanks @SebTardif.
- Redact credential-like fields from recipe and Node CLI wrapper output.
- Build the workspace SDK shim so compiled standalone examples run locally before the SDK package is published.
- Use canonical public model identifiers in SDK shim and Run Board fixtures.
- Refresh starter icons, TypeScript tooling and types, formatter, linter, test runner, and React/Vite dependencies, including Vite and esbuild security updates.
- Pin pnpm 10.34.5 and enforce a two-day minimum dependency release age across the workspace.
- Document the signed-tag, source-only GitHub release process.
