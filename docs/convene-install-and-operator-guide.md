<p align="center">
  <a href="https://agentivlabs.ai">
    <img src="../assets/convene-icon.png" width="80" height="80" alt="Convene logo" />
  </a>
</p>

<h1 align="center">Convene Beta Install, Platform &amp; Operator Guide</h1>

<p align="center">
  An open-source AI workspace (Beta) for utility operations, compliance preparation, and business teams.
</p>

<p align="center">
  <a href="#current-status"><strong>Current Status</strong></a> ·
  <a href="#quick-start-from-source">Quick Start</a> ·
  <a href="#installation-from-source">Install From Source</a> ·
  <a href="#provider-setup">Provider Setup (Pi &amp; Others)</a> ·
  <a href="#optional-convene-vault">Optional Vault</a> ·
  <a href="#verification">Verification</a> ·
  <a href="#troubleshooting">Troubleshooting</a> ·
  <a href="../README.md">Back to README</a> ·
  <a href="https://agentivlabs.ai">Website</a>
</p>

---

## Current Status

This companion guide reflects **Convene Beta (`0.1.16`)** as built from this source revision. Convene's active Beta release stage is distinct from prebuilt installer distribution, which is not published yet:

| Capability | Status (Beta `0.1.16` source) | Notes |
| --- | --- | --- |
| Convene Desktop & Web UI (from source) | ✅ Working | Built on Electron `44.12.2`, Node `26.14.0`, `pnpm@12.26.0` via `vp` |
| Headless server & browser UI | ✅ Working | `vp run dev` (dev) or built `node apps/server/dist/bin.mjs` |
| Native managed SSH remote environments | ✅ Working | Connect Desktop to a remote host running Convene server and providers |
| 9 built-in harnesses + ACP Registry | ✅ Working | Harness CLIs are installed and authenticated separately on the execution host |
| Local open models (Ollama / LM Studio / MLX / vLLM) | ✅ Working | Native in `Pi`, `OpenCode`, `Codex --oss`; local endpoint in `Claude Code` and `fx` |
| Unsigned local desktop installers (`release/`) | ✅ Buildable from source | `vp run dist:desktop:dmg`, `dist:desktop:linux`, or `dist:desktop:win` |
| Signed desktop installers | ⬜ Not published | Source builds only in this revision; no signed macOS, Windows, or Linux downloads yet |
| Package-manager packages & mobile store builds | ⬜ Not published | No Homebrew, Winget, Scoop, AUR, Nix, App Store, or Google Play packages are published for Convene |
| Live ITSM / CMMS / SIEM / HR connectors | ⬜ Not included | Evidence review works against scoped exports and local files |
| Enterprise SSO, RBAC, org policies, centralized audit | ⬜ Deferred | Planned commercial **Convene Enterprise** scope; not built in this revision |

---

## Contents

- [Current Status](#current-status)
- [What Convene Is and Why It Exists](#what-convene-is-and-why-it-exists)
- [Where Convene Runs (Architecture)](#where-convene-runs-architecture)
- [What Teams Actually Do in Convene](#what-teams-actually-do-in-convene)
- [First Successful Example](#first-successful-example)
- [Optional Convene Vault](#optional-convene-vault)
- [Prerequisites and Supported Platforms](#prerequisites-and-supported-platforms)
- [Quick Start (From Source)](#quick-start-from-source)
- [Installation From Source](#installation-from-source)
- [Repository Scripts](#repository-scripts)
- [Provider Setup](#provider-setup)
- [Verification](#verification)
- [Troubleshooting](#troubleshooting)
- [Updating](#updating)
- [Repository Layout](#repository-layout)
- [Documentation and Services](#documentation-and-services)
- [License and Legal](#license-and-legal)

---

## What Convene Is and Why It Exists

Convene is a desktop and web workspace for teams that want to use AI assistants against their own files, tickets, procedures, and evidence without handing control of their data or model choices to a closed vendor platform.

**Operational-technology (OT) and electric-utility origins.** Convene grew out of electric-utility operational and cybersecurity compliance work, including NERC CIP evidence gathering, patch and configuration-change review, and internal Reliability Standard Audit Worksheet (RSAW) preparation. In regulated OT environments:

- Answers must trace directly back to source files, tickets, dates, and named human reviewers rather than unsupported summaries.
- Teams need to choose approved **local open models** or **approved cloud models** depending on data sensitivity and network boundaries.
- Engineers, analysts, and compliance leads work across multiple active workstreams at once and should not have to learn software-development tools to manage AI-assisted work.

**Bring Your Own Intelligence (BYOI).** Convene does not resell tokens or lock you to one AI vendor. It orchestrates the AI harnesses and models already installed and approved on your workstation or server.

Convene is an unofficial fork of T3 Code (https://github.com/pingdotgg/t3code), maintained independently by Agentiv Labs. It is not affiliated with, sponsored by, or endorsed by T3 Tools Inc. The original MIT copyright notice is preserved in [LICENSE](../LICENSE), and upstream trademark boundaries are retained for reference in [TRADEMARK.md](../TRADEMARK.md).

---

## Where Convene Runs (Architecture)

Convene separates the **interface** (desktop app or browser) from the **execution environment** (local machine or remote server over SSH). Provider CLIs and files stay on the execution environment host.

```
+-------------------------------------------------------------------+
|  Human Operator (Desktop App or Browser)                          |
|  Reviews diffs, evidence citations, and explicit approval gates   |
+---------------------------------+---------------------------------+
                                  |
                  local loopback  |  or native SSH / LAN / Tailscale
                                  v
+-------------------------------------------------------------------+
|  Convene Server (runs on the environment host)                    |
|  Manages projects, parallel threads, subagents, permission modes  |
+---------------------------------+---------------------------------+
                                  |
              spawns installed    |  provider CLI on that same host
                                  v
+-------------------------------------------------------------------+
|  Approved AI Harnesses & Models (BYOI)                            |
|  Built-in: Pi (recommended), Codex, Claude Code, OpenCode,        |
|            Antigravity, Grok Build, Muse Code, Kiro, fx           |
|  Extensible: other compatible agents via ACP Registry             |
|  Models: local open models (Ollama/LM Studio/MLX/vLLM) or cloud   |
+---------------------------------+---------------------------------+
                                  |
                       reads and  |  edits files inside chosen scope
                                  v
+-------------------------------------------------------------------+
|  Customer-Controlled Project Folders                              |
|  Any ordinary folder  -- OR --  Optional Markdown Convene Vault   |
+-------------------------------------------------------------------+
```

**Supported execution patterns:**

- **Single workstation:** Run Convene Desktop or the local web server directly against folders on your macOS, Linux, or Windows (native or WSL2) machine.
- **Desktop connected to a remote server over native SSH:** Keep files, provider credentials, and local GPU/MLX models on a dedicated Linux or macOS host and drive them from the Convene Desktop app over native SSH (configured in **Settings -> Environments**).
- **Local-model operation:** Pair a local-capable harness (`Pi`, `OpenCode`, or `Codex --oss`) with a local inference server (`Ollama`, `LM Studio`, `vLLM`, `llama.cpp`, or `MLX`) when data must stay on local hardware.

> **Data egress and provider boundary:** Convene passes prompts and file excerpts read during a thread to whichever AI harness and model you select on the execution host. Hosted/cloud models transmit that context to the selected provider under that provider's terms. Choosing a local model alone does not establish network isolation; verify with external egress blocked before relying on any local setup for restricted records.

---

## What Teams Actually Do in Convene

Instead of a single chat window, Convene lets a team run **several workstreams at once** with distinct scopes, visible progress, source-cited evidence, and explicit pending human decisions, then converge into one coordinated handoff:

```
Workstream A (Patch & Change Review)   --> inspects CSV exports & proof files  --> flags missing proof (Awaiting)
Workstream B (Access Revocation Check) --> cross-checks HR dates vs badge logs --> flags anomaly for human review
Workstream C (Draft Audit Narrative)   --> assembles cited draft & QA check    --> awaits named human approval
                                                      |
                                                      v
                                    One Coordinated Human Handoff & Review
```

Core day-to-day workflows supported in this revision:

- **Parallel threads and subagents:** Keep separate workstreams open simultaneously without mixing context; review each thread's files, diffs, and open questions independently.
- **Source-cited evidence review:** Compare spreadsheets, CSV exports, Markdown notes, change tickets, and policy text side by side and trace every finding to a file path and record ID.
- **Permission modes:** Run agents in **Supervised** (asks before commands and edits), **Auto-accept edits** (prompts before shell commands), or **Full access** per thread ([Permission modes](./user/permission-modes.md)).
- **Human review and continuity:** Human operators inspect diffs, verify citations against source files, and hold final approval and release authority. Resume threads cleanly across sessions.

> **Important boundary:** Parallel threads organize context and workflow, but they do **not** provide OS-level filesystem isolation or safe simultaneous writes to the same file from two sessions. For shared folders, use single-writer discipline or separate Git worktrees/branches.

---

## First Successful Example

You do not need a Vault or any live enterprise connector to verify Convene. This repository includes a ready-to-open fictional sample folder at [`examples/firewall-review/`](../examples/firewall-review/) containing three files:

- [`examples/firewall-review/assets.csv`](../examples/firewall-review/assets.csv) (asset inventory with accountable owner and hands-on SME contact)
- [`examples/firewall-review/change-tickets.csv`](../examples/firewall-review/change-tickets.csv) (two closed firewall firmware change tickets, one missing proof)
- [`examples/firewall-review/fw-001-patch-verification-2026-12-09.txt`](../examples/firewall-review/fw-001-patch-verification-2026-12-09.txt) (dated post-change device verification record for `FW-001` / `CHG-1001`)

This works identically on macOS, Windows, and Linux with no shell commands needed:

1. Open the [`examples/firewall-review/`](../examples/firewall-review/) folder inside your cloned repository in Convene (**Add project** -> **Local folder**).
2. Start a new thread using your configured provider (for example, **Pi**) in **Supervised** mode and ask:

   > Using only the files in this folder, tell me which firewall has an evidenced firmware update, which has an open evidence gap, who the hands-on contact is, and cite the exact filenames and ticket IDs (including any device verification file on disk). Do not modify any files.

3. **Expected result:** The assistant cites `assets.csv`, `change-tickets.csv`, and `fw-001-patch-verification-2026-12-09.txt`; confirms `FW-001` (`CHG-1001`, `2026-12-09`, firmware `7.4.3-hf2`) is backed by `fw-001-patch-verification-2026-12-09.txt` on disk; flags `FW-002` (`CHG-1002`) as an open evidence gap because no verification file exists; distinguishes hands-on contact `J. Patel` (`+1 (503) 555-0110`) from accountable owner `E. Alvarez`; and leaves the folder unmodified.
4. Ask a follow-up in the same thread (*"Draft a short follow-up request to J. Patel asking for the missing verification record on CHG-1002; do not send anything"*) to verify multi-turn context continuity before closing out.

---

## Optional Convene Vault

Convene works on **any ordinary folder** with zero Vault required.

When teams want repeatable operating structure across sessions, the **optional Convene Vault** adds a plain-Markdown workspace method on top of Convene:

- **Shared rules and role contracts:** Plain-Markdown instructions defining orchestrator routing, specialist scopes, and mandatory QA review before saving or publishing.
- **Lanes, projects, and daily briefs:** Separate standing operating lanes and bounded projects with human-readable briefs and session checkpoints.
- **Deterministic helper scripts:** Validation scripts for structure, citations, date-window ticket queries, and lane-scoped checkpoints.

**What this repository does (and does not) include:**

- This repository contains the **Convene application source code** plus the three-file fictional walkthrough sample in [`examples/firewall-review/`](../examples/firewall-review/).
- Private industry-specific Vault configurations (such as Agentiv Labs' electric-utility NERC CIP Vault) and synthetic utility sample corpora are maintained separately from this public application repository.
- **Workflow instructions vs. technical enforcement:** A Markdown Vault uses plain-text workflow instructions and optional deterministic check scripts to guide roles, lane boundaries, and QA checks. It does **not** provide OS/filesystem access controls, automated compliance determinations, or automated regulatory filing. Utilities using Convene prepare operational records and draft RSAW inputs internally; named human reviewers retain all compliance and release authority, and Convene is not a routine auditor portal.

See [https://agentivlabs.ai/vault.html](https://agentivlabs.ai/vault.html) and [https://agentivlabs.ai/editions.html](https://agentivlabs.ai/editions.html) for conceptual overviews.

---

## Prerequisites and Supported Platforms

### Required on All Build Hosts

- **Git**
- **Vite+ (`vp`)**, which installs and pins the exact **Node.js `26.14.0`** and **`pnpm@12.26.0`** toolchain declared in root [`package.json`](../package.json)
- **At least one installed, authenticated AI harness CLI** on the machine where Convene's server runs (see [Provider Setup](#provider-setup); for **Pi**, Node.js `22.19+` and Pi `0.84.3+`)

Install Vite+ (`vp`):

```bash
# macOS / Linux
curl -fsSL https://vite.plus | bash
```

```powershell
# Windows (PowerShell)
irm https://vite.plus/ps1 | iex
```

### Platform-Specific Prerequisites (Desktop Artifacts and Native Telemetry)

| Platform | Dev & Web Server | Local Unsigned Desktop Installers (`release/`) |
| --- | --- | --- |
| **macOS** (Apple Silicon & Intel) | `git`, `vp` | Xcode Command Line Tools (`xcode-select --install`) + Rust stable (`rustup`). For cross-arch builds: `rustup target add aarch64-apple-darwin x86_64-apple-darwin`. |
| **Linux** (Ubuntu 24.04 / Debian 13, Fedora, Arch) | `git`, `vp` | Rust stable (`rustup`), C/C++ toolchain, `libsecret` dev headers, `pkg-config`, ImageMagick, Electron runtime libs (`gtk3`, `nss`, `alsa`, `gbm`). See commands below. |
| **Windows** (x64 / ARM64, Native & WSL2) | `git` (`-c core.longpaths=true`), `vp` | Rust stable (`x86_64-pc-windows-msvc` or `aarch64-pc-windows-msvc`), Python 3, Visual Studio Build Tools (**Desktop development with C++**, Windows SDK, MSVC, Spectre-mitigated libs). |

Linux system dependencies for building AppImage desktop artifacts (from [`docs/operations/00_development.md`](./operations/00_development.md)):

```bash
# Ubuntu 24.04 / Debian 13 (on Ubuntu 22.04 / Debian 12 use libgtk-3-0 and libasound2)
sudo apt-get install build-essential libsecret-1-dev pkg-config imagemagick libgtk-3-0t64 libnss3 libasound2t64 libgbm1

# Fedora
sudo dnf install gcc gcc-c++ make libsecret-devel pkgconf-pkg-config ImageMagick gtk3 nss alsa-lib mesa-libgbm

# Arch Linux
sudo pacman -S base-devel libsecret pkgconf imagemagick gtk3 nss alsa-lib mesa
```

> **Note on Rust (`cargo`):** `vp run dev` builds `native/resource-monitor` via Cargo on first start if Rust is installed; without Rust, development mode still starts cleanly without process-telemetry graphs. Rust is required for building desktop installers.

---

## Quick Start (From Source)

Once `vp` and `git` are installed (on Windows, use `git clone -c core.longpaths=true https://github.com/agentivlabs/convene.git`):

```bash
# 1. Clone the repository and enter the directory
git clone https://github.com/agentivlabs/convene.git
cd convene

# 2. Install workspace dependencies using the pinned Node 26.14.0 / pnpm 12.26.0 toolchain
vp i

# 3. Start Convene in development mode (server + web UI)
vp run dev
```

Open the **pairing URL** printed in the terminal output (a bare `http://localhost:<port>` origin will not authenticate a fresh browser session).

To launch the **Electron Desktop app** directly from source instead:

```bash
vp run dev:desktop
```

---

## Installation From Source

### Option A: Build and Run Locally (Server + Web or Desktop)

```bash
# Install dependencies
vp i

# Build desktop and server bundles
vp run build:desktop

# Run the built headless server (pass --base-dir to isolate its state directory)
node apps/server/dist/bin.mjs serve --base-dir /tmp/convene-server

# Or start the built Electron desktop app
vp run start:desktop
```

### Option B: Build Unsigned Local Desktop Installers (`release/`)

Unsigned local installers are written to `release/` (run `vp run dist:desktop:artifact --help` for `--arch`, `--signed`, and `--keep-stage`):

```bash
# macOS DMG (host arch, or explicit arm64 / x64)
vp run dist:desktop:dmg
vp run dist:desktop:dmg:arm64
vp run dist:desktop:dmg:x64

# Linux AppImage (x64 default; ARM64 via dist:desktop:artifact)
vp run dist:desktop:linux
vp run dist:desktop:artifact --platform linux --target AppImage --arch arm64

# Windows NSIS installer (x64 / arm64)
vp run dist:desktop:win
vp run dist:desktop:win:x64
vp run dist:desktop:win:arm64
```

### Option C: Windows Subsystem for Linux (WSL2)

On Windows, you can install provider CLIs inside a WSL2 Linux distribution and select that distro under **Settings -> Sharing & access**. Convene manages its server runtime inside the selected WSL distro automatically.

### Current-Revision State Directory Flags (`0.1.16`)

Keep these exact flags in mind when running from this revision (see [`docs/technical-reference.md`](./technical-reference.md) for internal workspace package names and compatibility environment variables):

- **State directory flags (`--home-dir` vs. `--base-dir`):**
  - Use **`--home-dir <dir>`** with the dev runner (`vp run dev --home-dir /tmp/convene-dev --no-seed`, defined in `scripts/dev-runner.ts`).
  - Use **`--base-dir <dir>`** with the built server CLI (`node apps/server/dist/bin.mjs ... --base-dir /tmp/convene-server`).
  - Keep development server runs isolated from any active production profile directory.

---

## Repository Scripts

All scripts below are verified directly against root [`package.json`](../package.json):

| Command | What it does |
| --- | --- |
| `vp i` | Install workspace dependencies with pinned `pnpm@12.26.0` & Node `26.14.0` |
| `vp run dev` | Run Convene server + web UI in development mode |
| `vp run dev:desktop` | Run Convene Electron desktop app in development mode |
| `vp run dev:server` | Run only the backend server in development mode |
| `vp run dev:web` | Run only the web frontend dev server |
| `vp run dev:share` | Expose dev web port over Tailscale and print a pairing URL |
| `vp run build` | Build all applications under `apps/*` |
| `vp run build:desktop` | Build the desktop shell and server packages |
| `vp run start` | Start the built server package |
| `vp run start:desktop` | Launch the built Electron desktop app |
| `vp run dist:desktop:dmg` | Build unsigned macOS `.dmg` installer into `release/` |
| `vp run dist:desktop:linux` | Build unsigned Linux x64 AppImage into `release/` |
| `vp run dist:desktop:win` | Build unsigned Windows NSIS installer into `release/` |
| `vp run check` | Run full static checks (format, lint, typecheck, Effect rules) |
| `vp run check:changed` | Run CI's fast checks for files changed on the current branch |
| `vp run test` | Run the workspace test suite |
| `vp run fmt:check` | Verify formatting without modifying files |
| `vp run icons:check` | Verify brand icons are in sync |

---

## Provider Setup

Provider CLIs are installed and authenticated on the **execution environment's host machine** (your local workstation for local projects, or the remote SSH server for remote projects). Enable and refresh providers in **Settings -> Providers**.

### Recommended Starting Harness for Utility Teams: Pi

**Pi** (`0.84.3+`, requires Node.js `22.19+`) is Agentiv Labs' recommended starting harness for utility teams because it supports both **local open models** (Ollama, LM Studio, llama.cpp, vLLM, MLX) and **cloud models** natively, preserves session history, and supports optional extensions, while Convene remains fully compatible with all other supported harnesses.

1. **Install Pi on the server host:**

   ```bash
   npm install -g --ignore-scripts @earendil-works/pi-coding-agent
   ```

   *(Or use Pi's official installer from [pi.dev](https://pi.dev).)*

2. **Authenticate at least one model provider on that host:**
   - **Cloud models:** Run `pi` in a terminal on the server host and execute `/login`, or configure API keys in the Pi instance's environment variables in Convene Settings.
   - **Local open models (Ollama / LM Studio / llama.cpp / vLLM / MLX):** Define your local OpenAI-compatible provider in `~/.pi/agent/models.json` (see [Pi provider guide](./user/providers-pi.md)).

3. **Enable in Convene:** Open **Settings -> Providers**, select the target environment, enable **Pi**, and click **Refresh**. Set **Binary path** if `pi` is managed by a version manager not on the default server `PATH`.

> **Pi permission caveat:** Convene's permission modes (`Supervised`, `Auto-accept edits`, `Full access`) govern Pi's tool calls; they are **not** an OS-level sandbox.

### All Built-In Harnesses and Optional ACP Agents

Built-in options include the nine harnesses below, and you can add other compatible agents through [ACP](./user/providers-acp.md) (**Settings -> Providers -> Add provider -> Show more**; compatibility varies by agent):

| Harness | Local Open Models | Setup & Sign-In on Execution Host | Detailed Guide |
| --- | --- | --- | --- |
| **Pi** *(recommended)* | Native (`models.json`: Ollama, LM Studio, MLX, vLLM, llama.cpp) | Install Pi (`0.84.3+`, Node `22.19+`), run `pi` -> `/login` or configure local `models.json` | [providers-pi.md](./user/providers-pi.md) |
| **OpenCode** | Native (auto-discovers Ollama/LM Studio/vLLM + `opencode.jsonc`) | Install [OpenCode](https://opencode.ai), run `opencode auth login` | [providers-opencode.md](./user/providers-opencode.md) |
| **Codex** | Native (`--oss` / `wire_api = "responses"`; requires `/v1/responses`) | Install Codex CLI, run `codex login` (or configure `CODEX_HOME`/`config.toml` for `--oss`) | [providers-codex.md](./user/providers-codex.md) |
| **Claude Code** | Via local Anthropic `/v1/messages` endpoint (Ollama/LM Studio/LiteLLM) | Install Claude Code, run `claude auth login` (or set isolated `ANTHROPIC_BASE_URL` env vars) | [providers-claude.md](./user/providers-claude.md) |
| **fx** | Via custom OpenAI-compatible endpoint | Install [fx](https://fx.sh), run `fx login` | [providers-fx.md](./user/providers-fx.md) |
| **Antigravity** | Cloud-only in Convene's built-in provider | Sign in with Google via Welcome page or **Settings -> Providers** | [providers-antigravity.md](./user/providers-antigravity.md) |
| **Grok Build** | Cloud-only | Enable in Settings and sign in, or set `CURSOR_API_KEY` | [providers-grok.md](./user/providers-grok.md) |
| **Muse Code** | Cloud-only | Install Muse Code, run `muse login` | [providers-muse.md](./user/providers-muse.md) |
| **Kiro** *(Early Access)* | Cloud-only | Install Kiro CLI, run `kiro-cli login` | [providers-kiro.md](./user/providers-kiro.md) |
| **ACP Registry** | Depends on the ACP agent | Add compatible ACP agents under **Settings -> Providers -> Add provider** | [providers-acp.md](./user/providers-acp.md) |

---

## Verification

Run this checklist after installing from source to confirm your environment is healthy:

1. **Confirm pinned toolchain and clean repo state:**

   ```bash
   vp --version
   node -v
   git status --short
   ```

2. **Verify workspace integrity (optional fast check):**

   ```bash
   vp run check:changed
   ```

3. **Smoke-test with an isolated state directory (does not touch active profiles):**

   ```bash
   vp run dev --home-dir /tmp/convene-verify --no-seed
   ```

   Confirm the server prints a pairing URL and opens cleanly in your browser.
4. **Verify provider readiness:** Open **Settings -> Providers**, confirm your chosen provider (for example, **Pi**) shows ready, and confirm expected models appear in the model picker.
5. **Run the [First Successful Example](#first-successful-example):** Open [`examples/firewall-review/`](../examples/firewall-review/) and verify the assistant reads all three files (`assets.csv`, `change-tickets.csv`, `fw-001-patch-verification-2026-12-09.txt`), cites exact filenames and ticket IDs, flags the missing verification record on `CHG-1002`, and makes zero unauthorized edits.

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| Browser opens to an auth error on `http://localhost:<port>` | Opened bare origin instead of pairing URL | Open the full pairing URL printed by `vp run dev` once per browser profile. |
| Provider shows "not found" even though CLI works in terminal | Version manager (`nvm`, `fnm`, `mise`, Homebrew) not on server's default `PATH` | Set **Binary path** explicitly on the provider card in **Settings -> Providers**. |
| Provider readiness probe times out | Slow CLI cold start or large model catalog | Increase the provider probe timeout environment variable (ms) and restart. See [`docs/technical-reference.md`](./technical-reference.md#compatibility-environment-variables) and [`docs/user/install.md`](./user/install.md#provider-check-timeouts). |
| Expected cloud models are missing under **Pi** | Convene lists strictly what `pi` returns on the **target environment's host**; `~/.pi/agent/auth.json` is empty on that host | SSH into (or open a terminal on) the project's execution host, run `pi` -> `/login`, then click **Refresh** in **Settings -> Providers**. Remember that **Codex** and **Antigravity** are separate top-level harnesses with their own sign-ins. |
| Pi skips project skills or extensions | Project directory is not yet trusted by Pi | Run `pi` inside that folder on the server host, run `/trust`, and start a new thread (or pass `--no-approve` in Pi launch arguments to keep project files disabled). |
| `git clone` fails on Windows with path-length errors | Windows `MAX_PATH` limit on nested repository paths | Re-clone with `git clone -c core.longpaths=true https://github.com/agentivlabs/convene.git`. |
| Process telemetry missing in `vp run dev` | Rust (`cargo`) not installed on host | Expected: dev runs without `native/resource-monitor`. Install Rust stable (`rustup`) if you want telemetry or desktop installer builds. |
| Dev server collides with an existing local profile | Default state directory shared across runs | Pass `--home-dir /tmp/convene-dev --no-seed` (or set a port offset via [`docs/technical-reference.md`](./technical-reference.md#compatibility-environment-variables)); for the built CLI use `--base-dir`. |

---

## Updating

Because signed auto-updating desktop releases are not published in this revision, update a source installation manually:

```bash
git pull --ff-only
vp i
vp run build:desktop
```

If you built a local unsigned installer, re-run `vp run dist:desktop:dmg`, `vp run dist:desktop:linux`, or `vp run dist:desktop:win` and replace your local app bundle.

Update provider CLIs independently on each execution host (for example, `pi update`, your system package manager, or **Update now** on supported provider cards in **Settings -> Providers**). See [`docs/user/updating.md`](./user/updating.md) for details.

---

## Repository Layout

```
apps/
  desktop/          Electron desktop shell (productName: "Convene")
  server/           Backend server and CLI entrypoint (apps/server/dist/bin.mjs)
  web/              Browser / desktop workspace UI
  mobile/           Mobile client workspace (not published to app stores)
packages/           Shared contracts, client runtime, provider drivers, SSH & Tailscale modules
native/
  resource-monitor/ Optional Rust host-telemetry helper
scripts/            Dev runner, artifact builders, checks, and test helpers
examples/
  firewall-review/  Fictional 3-file sample folder for the First Successful Example
docs/
  technical-reference.md  Internal package names and compatibility environment variables
  user/             Operator guides (install, providers, SSH/remote access, permissions, FAQ)
  operations/       Development runbook, devcontainer, and release engineering notes
  internals/        Architecture and environment-auth references
assets/             Convene application and web icons
LICENSE             MIT license and copyright notices
TRADEMARK.md        Upstream trademark and fork policy retained for reference
```

---

## Documentation and Services

### Key Guides in This Repository

- [All documentation index](./README.md)
- [Internal package & environment variable reference](./technical-reference.md)
- [Install and provider setup details](./user/install.md)
- [Pi provider guide](./user/providers-pi.md) & [ACP Registry agents](./user/providers-acp.md)
- [Remote access & SSH environments](./user/remote-access.md)
- [Permission modes](./user/permission-modes.md)
- [Working with parallel threads](./user/thread-sidebar.md) & [Source control](./user/source-control.md)
- [Telemetry reference](./user/telemetry.md) & [FAQ](./user/faq.md)
- [Development runbook](./operations/00_development.md) & [Architecture overview](./internals/01_architecture.md)

### Security Disclosures and Contributions

- **Security reports for Convene:** Report vulnerabilities in Convene privately to **[sean@agentivlabs.ai](mailto:sean@agentivlabs.ai)**.
- **Contributions and bug reports:** Convene is maintained by Agentiv Labs. Run `vp run check:changed` and keep changes focused and reproducible.

### About Agentiv Labs

Convene is free, open-source software maintained by **Agentiv Labs** ([agentivlabs.ai](https://agentivlabs.ai) · [Editions](https://agentivlabs.ai/editions.html)). Organizations can run Convene independently without a service contract. For discovery-led implementation, customization, or hands-on onsite team training, contact [sean@agentivlabs.ai](mailto:sean@agentivlabs.ai).

---

## License and Legal

Convene is licensed under the [MIT License](../LICENSE), with Convene modifications and additions copyrighted by Agentiv Labs and the original upstream copyright notice preserved verbatim. See [`TRADEMARK.md`](../TRADEMARK.md) for upstream trademark and fork boundaries.
