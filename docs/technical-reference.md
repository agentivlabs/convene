# Technical Reference: Internal Package & Compatibility Identifiers (`0.1.16`)

Convene displays as **Convene** (`apps/desktop/package.json` `productName: "Convene"`) and uses production desktop/CLI identity `convene` / `ai.agentivlabs.convene` (`~/.convene`, `convene://`, `convene` CLI shim). For compatibility with upstream code and workspace tooling, certain internal package names, environment variables, and development paths still use legacy identifiers:

## Internal Workspace Packages

- Workspace packages under `packages/*` and `apps/*` retain `@t3tools/*` internal scope names (and the server workspace package name `t3`) so monorepo builds and TypeScript project references stay intact.
- `vp run build:desktop` builds the desktop shell (`@t3tools/desktop`) and server (`t3`) packages together.
- The built server entrypoint is `apps/server/dist/bin.mjs`.

## State Directories and CLI Flags

- **Production desktop/CLI default home:** `~/.convene` (isolated from any existing `~/.t3` installation).
- **Development runner (`vp run dev`):** Defaults to `~/.t3/dev` (plain clones) or `<worktree>/.t3/userdata` (linked worktrees). Override with `--home-dir <dir>` (e.g., `vp run dev --home-dir /tmp/convene-dev --no-seed`, defined in `scripts/dev-runner.ts`). Never point a development server at an active production `~/.t3/userdata` directory.
- **Built server CLI (`node apps/server/dist/bin.mjs`):** Override the state directory with `--base-dir <dir>` (e.g., `node apps/server/dist/bin.mjs serve --base-dir /tmp/convene-server`).

## Compatibility Environment Variables

| Variable | Purpose |
| --- | --- |
| `T3CODE_HOME` | Override the default state directory for server/CLI invocations |
| `T3CODE_PORT_OFFSET` | Shift local development ports to avoid colliding with another running profile |
| `T3CODE_PI_PROBE_TIMEOUT_MS` | Increase provider readiness probe timeout (ms) for `pi` (for example, `60000`) |
| `T3CODE_CODEX_PROBE_TIMEOUT_MS` | Increase provider readiness probe timeout (ms) for `codex` (for example, `60000`) |
| `T3CODE_TELEMETRY_HOST` / `T3CODE_TELEMETRY_KEY` | Optional self-hosted telemetry endpoint and key; telemetry is disabled by default when unset |
| `T3CODE_MODEL_MANIFEST_URL` | Optional remote model manifest URL; Convene uses the bundled manifest by default when unset |
| `T3CODE_TRIAGE_REPOSITORY_URL` | Optional repository URL for triage source cloning; disabled by default when unset |
