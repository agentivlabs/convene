<p align="center">
  <a href="https://agentivlabs.ai">
    <img src="./assets/convene-icon.png" width="80" height="80" alt="Convene logo" />
  </a>
</p>

<h1 align="center">Convene <sup>Beta</sup></h1>

<p align="center">An open-source AI workspace (Beta) for utility operations, compliance preparation, and business teams.</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="#built-in-reports-menu">Reports (<code>/reports</code>)</a> ·
  <a href="#try-the-sample">Sample</a> ·
  <a href="./docs/convene-install-and-operator-guide.md">Operator Guide</a> ·
  <a href="./docs/README.md">Docs</a> ·
  <a href="https://agentivlabs.ai">Website</a>
</p>

<p align="center">
  <img src="./docs/images/convene-workspace-preview.png" width="75%" alt="Convene workspace preview using fictional sample records" />
</p>

Convene runs the AI agents already installed on your workstation or server and gives utility operations, compliance, and business teams one fast workspace to coordinate parallel workstreams, inspect evidence, and keep named humans in control of every decision.

It works with **Pi** _(recommended starting harness for utility teams)_, Claude Code, Codex, OpenCode, Antigravity, Grok Build, Kiro, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent, using local open models (Ollama, LM Studio, MLX, vLLM) or your existing approved cloud subscriptions.

## What you get

- **Bring Your Own Intelligence (BYOI).** Convene does not resell tokens or lock you to one AI vendor. It drives the approved local or cloud harnesses already installed on your execution host.
- **Every agent in one place.** Switch between models and harnesses per thread, from local open models on your own hardware to approved cloud providers.
- **Parallel workstreams with human review.** Run patch reviews, access checks, and draft audit narratives side by side with distinct scopes, cited sources, and explicit human approval gates. _(Parallel threads organize context; they do not provide OS-level filesystem isolation or safe simultaneous writes to the same file.)_
- **Remote ready over web and SSH.** Keep files, credentials, and local GPU/MLX models on a dedicated Linux or macOS host and access the Convene workspace from any desktop or mobile browser over Tailscale, LAN, or SSH port forwarding ([remote access](./docs/user/remote-access.md)).
- **Works on any folder, plus optional Convene Vault.** Open any ordinary local folder immediately, or pair Convene with the optional plain-Markdown [Convene Vault](https://agentivlabs.ai/vault.html) structure for reusable roles, lanes, and review workflows. _(Markdown workflow rules guide teams; they do not replace OS access controls or human compliance authority.)_
- **Built-in `/reports` NERC CIP catalog browser.** Type `/reports` in the composer to browse 54 editable NERC CIP report requests—17 standard-level reports across `CIP-002` through `CIP-015`, 13 general report views, and 24 focused requirement views—and insert an editable draft without sending automatically or running scripts. Built-in commands such as `/clear` and plain-language requests continue to work unchanged.
- **Git built in.** Isolate edits in worktrees, review exact diffs before anything is saved, and keep a clean audit trail.
- **Open.** Source code is MIT licensed (see [License and attribution](#license-and-attribution)).

## Install

### Current availability (Beta · `0.1.16`)

Convene is in active **Beta** (`0.1.16`) and is currently **build-from-source only**. It runs as a web-first server hosting the browser-based **Convene workspace** (with desktop and mobile browser support). Prebuilt installers, package-manager packages, and mobile store builds are **not published** yet.

### From source

Install [Vite+ (`vp`)](https://vite.plus) to pin Node `26.14.0` and `pnpm@12.26.0`, then clone and run:

```bash
git clone https://github.com/agentivlabs/convene.git
cd convene
vp i
vp run dev
```

Open the pairing URL printed in the terminal to launch the Convene workspace in your browser. To build and run the standalone web server and bundled Convene workspace locally:

```bash
vp run --filter t3 build
node apps/server/dist/bin.mjs serve --base-dir /tmp/convene-server
```

See the [Install, Platform & Operator Guide](./docs/convene-install-and-operator-guide.md) for full macOS, Linux, Windows/WSL2 prerequisites, `--home-dir` / `--base-dir` flags, repository scripts, and troubleshooting.

### Sign in to an agent

Convene needs at least one agent CLI installed and authenticated on the execution host. For utility teams, Agentiv Labs recommends starting with **Pi** (`0.84.3+`, Node `22.19+`), which supports both local open models and cloud providers natively:

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
pi   # run /login for cloud providers, or configure ~/.pi/agent/models.json for local models
```

Then enable and refresh the provider in **Settings -> Providers**. See [Pi provider guide](./docs/user/providers-pi.md) and the [full provider matrix](./docs/convene-install-and-operator-guide.md#provider-setup) for Codex, Claude Code, OpenCode, Antigravity, and ACP setup. _(Context read during a thread is sent to whichever harness and model you select; verify local-only setups with external egress blocked before using restricted records.)_

## Built-in `/reports` menu

Type `/reports` in the Convene workspace composer (or choose `/reports` from the `/` slash menu) to browse **54 editable NERC CIP report requests** organized in numerical standard order—or skip the menu and ask in plain language. Selecting any item inserts an **editable plain-language draft** into the composer and **never sends automatically or runs scripts**; built-in commands such as `/clear` continue to work unchanged.

### What is in the `/reports` catalog (54 choices)

- **General report views (13 · `Template-ready`):** Cross-standard views usable for any requirement (`Status`, `Evidence`, `Gaps`, `Exceptions`, `Deadlines`, `Ownership`, `Changes`, `Audit`, `Sample`, `RSAW`, `Remediation`, `Summary`, and `Reconcile`).
- **Standard-level reports (`CIP-002` through `CIP-015` · 17 named reports):**
  - **`CIP-002` (`4 · Generated`):** `CIP-002-Registration-and-Facility-Inventory`, `CIP-002-BES-Cyber-System-Categorization`, `CIP-002-Manager-and-Delegation-Matrix`, and `CIP-002-Transfer-and-Scope-Audit` (backed by deterministic generators and templates in the private electric-utility Vault starter).
  - **`CIP-003` through `CIP-015` (`13 · Template-ready`):** One named report template per standard in numerical order—`CIP-003` Security Management & Authority, `CIP-004` Personnel, Training & Access, `CIP-005` ESP & Remote Access, `CIP-006` Physical Security & PACS, `CIP-007` System Security & Patch, `CIP-008` Incident Response & Testing, `CIP-009` Recovery Plan & Testing, `CIP-010` Config Change & Vulnerability Assessment, `CIP-011` BCSI Protection & Disposal, `CIP-012` Control Center Communications, `CIP-013` Supply Chain Risk, `CIP-014` Physical Transmission Security (applicability-dependent), and `CIP-015` INSM Readiness & Monitoring (future-effective readiness).
- **Focused requirement views (`24 · Template-ready`, separated under their corresponding standards):**
  - **`CIP-004 R4` · Access management (6):** Authorized users, access reconciliation, quarterly review, privilege review, orphaned access, excessive access.
  - **`CIP-005 R1` · Electronic Security Perimeters (5):** Perimeters, access points, firewall rules, rule justification, firewall reconciliation.
  - **`CIP-007 R2` · Security patch management (7):** Patch sources, patch evaluations, patch applicability, patch installations, mitigation plans, extensions, patch reconciliation.
  - **`CIP-010 R1` · Configuration change management (6):** Baselines, deviations, change approvals, baseline updates, control verification, change reconciliation.

### Example editable draft (`CIP-005 R1 · Firewall rules`)

Choosing **`CIP-005 R1 · Firewall rules`** (`Template-ready`) inserts an editable draft in the composer without sending:

> Prepare the CIP-005 R1 Firewall rules report (Inbound and outbound permissions) for [facility and asset scope] covering [reporting period and cutoff] using [source records or approved project folders].
>
> Use `06 AI Team/AI Team Knowledge/Templates/Utility/Reports/Requirement-Library/CIP-005-R1.md#firewall-rules` when available in this workspace (or the approved project folders). Cite exact source records, separate missing evidence from compliance conclusions, and leave human decisions open for review.

**Private Vault boundary & human review:** This repository contains only the catalog metadata and editable prompt builder—no proprietary Vault template files, report generators, or customer data are included. The private electric-utility Convene Vault starter is optional and shared separately through a guided walkthrough ([demos@agentivlabs.ai](mailto:demos@agentivlabs.ai)); Convene itself is free MIT-licensed software and works on your existing folders. Every report draft cites approved source records, separates missing evidence from compliance conclusions, and leaves all compliance decisions to a qualified human reviewer. See the [Convene Vault reporting overview](https://agentivlabs.ai/vault.html#reporting).

## Try the sample

This repository includes a ready-to-open, entirely fictional three-file sample at [`examples/firewall-review/`](./examples/firewall-review/) (`assets.csv`, `change-tickets.csv`, and `fw-001-patch-verification-2026-12-09.txt`). No shell commands or Vault are required on macOS, Windows, or Linux:

1. In Convene, choose **Add project -> Local folder** and select [`examples/firewall-review/`](./examples/firewall-review/).
2. Start a thread in **Supervised** mode and ask:
   > Using only the files in this folder, tell me which firewall has an evidenced firmware update, which has an open evidence gap, who the hands-on contact is, and cite the exact filenames and ticket IDs (including any device verification file on disk). Do not modify any files.
3. **Expected result:** The assistant confirms `FW-001` (`CHG-1001`, `2026-12-09`, firmware `7.4.3-hf2`) is backed by `fw-001-patch-verification-2026-12-09.txt`; flags `FW-002` (`CHG-1002`) as an open evidence gap with no verification file on disk; distinguishes hands-on contact `J. Patel` (`+1 (503) 555-0110`) from accountable owner `E. Alvarez`; and modifies no files.
4. **Follow-up:** Ask _"Draft a short follow-up request to J. Patel asking for the missing verification record on CHG-1002; do not send anything"_ to test multi-turn continuity.

## "Wait, what are you selling me?"

Convene itself is free, MIT-licensed browser workspace software maintained by **Agentiv Labs** ([agentivlabs.ai](https://agentivlabs.ai) · [Convene Vault](https://agentivlabs.ai/vault.html#reporting) · [Technical Guide](https://agentivlabs.ai/technical-guide.html) · [Security](https://agentivlabs.ai/security.html)). Any organization can build and self-host Convene independently with no license fee and no service agreement required. AI models and third-party services are not included.

Convene grew out of real electric-utility operational and NERC CIP compliance work where teams needed source-cited evidence, local model options, and multi-workstream coordination without vendor lock-in. Organizations that want a guided walkthrough of the fictional Wrenhollow Cairn demo and optional private electric-utility Vault starter can email [demos@agentivlabs.ai](mailto:demos@agentivlabs.ai). For optional implementation, custom reports, or general inquiries, contact [hello@agentivlabs.ai](mailto:hello@agentivlabs.ai). Multi-user SSO, RBAC, and centralized audit controls are not built into this revision.

## Documentation

- [Full Install, Platform, Provider & Operator Guide](./docs/convene-install-and-operator-guide.md)
- [Internal Package & Compatibility Reference](./docs/technical-reference.md)
- [Pi provider guide](./docs/user/providers-pi.md)
- [Remote access over SSH and Tailscale](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [FAQ](./docs/user/faq.md)

[All docs](./docs/README.md) has the full list.

## Security and contributing

- **Security disclosures:** Report Convene security issues privately to [security@agentivlabs.ai](mailto:security@agentivlabs.ai). See [`SECURITY.md`](./SECURITY.md).
- **Contributions:** Keep changes focused and reproducible, and run `vp run check:changed` before submitting. See [`CONTRIBUTING.md`](./CONTRIBUTING.md).

## License and attribution

Convene is licensed under the [MIT License](./LICENSE), with Convene modifications and additions copyrighted by Agentiv Labs and the original upstream copyright notice preserved verbatim.

Convene is an unofficial fork of T3 Code (https://github.com/pingdotgg/t3code), maintained independently by Agentiv Labs. It is not affiliated with, sponsored by, or endorsed by T3 Tools Inc. Upstream trademark and fork boundaries are retained for reference in [TRADEMARK.md](./TRADEMARK.md).
