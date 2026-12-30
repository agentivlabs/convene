# Convene

[Convene](README.md) is an open-source AI workspace maintained by Agentiv Labs for utility operations, compliance preparation, and business teams. It runs agents installed on the user's workstation or server. Keep evidence traceable to its sources and leave compliance decisions to human reviewers.

Convene is in beta and available only from source. The Node server hosts the web workspace for desktop and mobile browsers. Users connect locally or over LAN, Tailscale, or SSH port forwarding. Native mobile source is included. Convene publishes no prebuilt installers, packages, or mobile store builds.

You are the coding agent working on this repository. In Convene, users direct agents in threads. Parallel threads can write to the same files, so coordinate edits. See the [glossary](docs/internals/00_glossary.md) for environments, projects, turns, providers, and checkpoints.

Some inherited docs and skills describe upstream releases or hosted services. Check the [README](README.md#install), [operator guide](docs/convene-install-and-operator-guide.md#quick-start-from-source), and current code for what Convene supports. Names such as `t3` (the server package), `@t3tools`, `T3CODE_HOME`, and `.t3` remain in use.

## Protect running sessions and data

- The server starts agents and terminals with its OS user's permissions. Treat `~/.t3/userdata`, `~/.convene/userdata`, and all custom live data directories as read-only. Never start a dev server against them, open them for writing, or clean them up. Keep secrets and pairing links out of logs, commits, and shared evidence.
- Never kill processes by name, path, or worktree pattern (`pkill -f`, `pgrep | kill`). Stop only a PID you captured at launch or the owner of your port from `ss -H -ltnp` after confirming `/proc/<pid>/cwd` is your worktree.
- Run dev servers, Metro, and builds in your own shell. Keep them attached unless asked otherwise. Stop background tasks through the harness and check for surviving children. `vp` may leave Vite or the server running.
- Never set `VITE_HTTP_URL` or `VITE_WS_URL` in dev. Vite proxies requests on the browser's origin. Hardcoded localhost URLs break remote access.

## Setup and development

- Use Vite+ (`vp`) with the Node and pnpm versions pinned in [package.json](package.json). Run commands from the repository root unless specified. Wait while `.t3/setup-running` names a live PID. Check `.t3/setup-failed` for errors. If no `.t3/setup-*` marker exists, run `vp i`.
- `vp run dev` starts the server and web client. Read ports and the pairing URL from its output. Linked worktrees use their own `.t3/userdata` and can seed it from live data. Use `vp run dev --home-dir <isolated-dir> --no-seed` for fresh state. For a built server, pass `--base-dir <isolated-dir>`.
- To refresh the dev copy of `statev2.sqlite`, stop the server and run `vp run migrate-dev-db` in the linked worktree. Never symlink live data. Copy `secrets` or `settings.json` only when the flow requires them.
- When asked to share over Tailscale, use `vp run dev --share`. Give the full `pairingUrl` privately to the user. Never open their one-time link or configure `tailscale serve` by hand. See [reusable dev credentials](docs/operations/00_development.md#reusable-dev-credential).
- For another pairing link, `pair` checks `userdata` before `dev`. Never pass `~/.t3` or any shared live home.
  - With the default linked worktree setup, run `node apps/server/src/bin.ts pair --base-dir .t3` from that worktree's root.
  - In a plain clone, first start dev with `vp run dev --home-dir <isolated-dir> --no-seed`. Whenever you specify `--home-dir`, use that exact directory in `node apps/server/src/bin.ts pair --base-dir <isolated-dir>`.
- Place extra worktrees alongside this checkout and remove them when done. Keep plans, research notes, and temporary artifacts outside the worktree.

## Check affected surfaces

Before handing back frontend work, say which paths apply and what you verified.

- Check chat, Settings, the command palette, and keybindings. Make state changes visible and reversible. Walk the flow on desktop and mobile browsers, including remote connections and multiple devices or environments where relevant.
- Check shared changes against both native clients, `apps/mobile` (React Native) and `apps/mobile-nitro` (Nitro UI). Consider support in each provider adapter. Expose user actions through services that MCP tools and scheduled tasks can call.
- For UI copy, run `vp run i18n:generate` inside each affected app (`apps/web` and `apps/mobile`). Mobile covers Nitro too. Translate new entries under each app's `src/i18n/translations`, then run `vp run i18n:check` at the root. Marketing copy lives in `apps/marketing/src/i18n`.
- Watch WebSocket payload size, long-list rendering, and GPU use. Avoid continuously repainting animations. Update [documentation](#documentation) when guidance changes.

## Verification

- For Markdown-only changes, `vp fmt --check <paths>` covers formatting. Check links, anchors, paths, and commands against the checkout.
- Run `vp run check <paths>` on lintable code and `vp test run <files>` for targeted tests (optionally `-t "<name>"`). Plain `vp lint` and `vp check` lack the Effect plugin. Run Node snippets from the package that owns their dependencies.
- Before pushing or opening a PR, run **both** `vp run check:changed` and `vp run build`. If a command is blocked, run the relevant checks directly and record the failure, cause, and direct results. This checkout has no CI workflows, so report any gaps in coverage. Run the workspace test suite (`vp run test`) only when asked.
- Record proof for every fix. Follow [What to test](docs/internals/15_testing.md#what-to-test) when deciding which tests to keep. Prefer extending an existing case at the lowest layer that catches the regression. A narrow fix may need no permanent test. Drain async work without sleeps or polling. Use `await using screen = await render(...)` for web browser tests. For [scenarios](docs/internals/15_testing.md#scenarios), use `vp run scenarios:prove <scenario-file> --base <ref>`.
- For visible UI changes, the primary agent walks the flow in a real client and checks layout and usability. Use [test-t3-app](.agents/skills/test-t3-app/SKILL.md) for web or [test-t3-mobile](.agents/skills/test-t3-mobile/SKILL.md) for native mobile. Subagents do not launch dev servers. Prefer the free `Replay (dev)` provider unless testing provider-specific behavior. For React Native, run `vp run mobile:install <ios|android> [device-id]` before Metro.
- Before changing runtime agent instructions, MCP tools, generated titles, or other model-facing behavior, read [evals/README.md](evals/README.md) and run the relevant evals. They call paid models. For a model behavior bug, add a case that fails before the fix.

## Contributions and pull requests

- Follow [CONTRIBUTING.md](CONTRIBUTING.md). Keep one focused change per branch and PR. Preserve MIT notices and [trademark boundaries](TRADEMARK.md). Do not add upstream branding, telemetry, or update feeds.
- Read [SECURITY.md](SECURITY.md) before security work. Report Convene vulnerabilities privately to security@agentivlabs.ai. Keep them out of public issues and PRs.
- Open a PR only when explicitly asked. Check `git remote get-url origin` before using forge tools. Use plain-language conventional commit titles such as `fix(web): reduce CPU use when opening a thread`.
- Explain the problem and fix. Include tests and reproducible verification steps with results. For UI changes, include before-and-after screenshots or clear verification notes. A short video helps show timing or motion. Keep PR-only evidence out of Git. Identify the model and harness used.
- When asked to monitor a PR, use `watch_pull_request` if available. Check findings against the source, fix confirmed problems, and explain any dismissals.

## Documentation

- Use `docs/internals/` for durable architectural decisions, constraints across components, and traps the code cannot explain. Link to source for implementation details. Replace outdated guidance in place. Most code changes need no internal doc.
- Use `docs/user/` for tasks users can accomplish in the shipped product, including server setup. Keep maintainer setup, release, and debugging runbooks in `docs/operations/`.

## Architecture and style

- `apps/server` handles WebSockets, providers, checkpoints, and event-sourced orchestration (`Orchestrator` → `EventSink` → `EffectWorker`). Keep decisions pure and provider quirks in adapters. Use Effect services with `Effect.fn("Service.operation")` and thin transport handlers.
- Put wire schemas and small derived helpers in `packages/contracts`. Share runtime utilities through subpath exports in `packages/shared` and client connection and domain state in `packages/client-runtime`.
- Keep raw RPC clients in `rpc/` directories. Use `createEnvironmentRpcCommand` for client mutations, declare protected methods in `CLIENT_GUARDED_RPC_SCOPES`, and gate UI with `permissionAtom`. The server enforces permissions.
- `apps/web` uses React and Vite. Components in `apps/web/src/components/ui` own their styles (`shadcn/no-restyle`). Derive state during render and act in handlers. Reserve effects for external synchronization and explain them with `// oxlint-disable-next-line t3code/no-unreasoned-state-sync -- <why>`.
- Prefer inferred types and avoid `any`. Keep solutions small. Comment only on constraints or invariants the code cannot show (1–4 lines, `t3code/no-low-value-comments`). Raise conflicts with these guidelines before making exceptions.

### Internal docs by area

Read the relevant guides before changing code.

- [Architecture](docs/internals/01_architecture.md), [Effect services and errors](docs/internals/02_effect-services.md), [providers and ACP](docs/internals/03_providers.md)
- [Auth, MCP, and guest access](docs/internals/04_environment-auth.md), [remote routes and previews](docs/internals/05_remote.md), [relay internals](docs/internals/06_t3-connect.md)
- [Server updates and recovery](docs/internals/07_server-updates.md), [analytics](docs/internals/08_product-analytics.md), [client connections and sync](docs/internals/09_connection-runtime.md)
- [Web UI](docs/internals/10_web-ui.md), [mobile layout](docs/internals/11_mobile-layout.md), [navigation](docs/internals/12_mobile-navigation.md), [mobile development](docs/internals/13_mobile-development.md)
- [Translations](docs/internals/14_i18n.md), [testing](docs/internals/15_testing.md), [performance](docs/internals/16_performance-regressions.md), [scripts](docs/internals/17_scripts.md)
