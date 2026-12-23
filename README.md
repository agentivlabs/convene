<p align="center">
  <a href="https://agentivlabs.ai">
    <img src="./assets/convene-icon.png" width="80" height="80" alt="Convene logo" />
  </a>
</p>

<h1 align="center">Convene <sup>Beta</sup></h1>

<p align="center">An open-source AI workspace (Beta) for utility operations, compliance preparation, and business teams.</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="#try-the-sample">Sample</a> ·
  <a href="./docs/convene-install-and-operator-guide.md">Operator Guide</a> ·
  <a href="./docs/README.md">Docs</a> ·
  <a href="https://agentivlabs.ai">Website</a>
</p>

<p align="center">
  <img src="./docs/images/convene-workspace-preview.png" width="75%" alt="Convene workspace preview using fictional sample records" />
</p>

Convene runs the AI agents already installed on your workstation or server and gives utility operations, compliance, and business teams one fast workspace to coordinate parallel workstreams, inspect evidence, and keep named humans in control of every decision.

It works with **Pi** *(recommended starting harness for utility teams)*, Claude Code, Codex, OpenCode, Antigravity, Grok Build, Kiro, Muse Code, fx, and any [ACP](./docs/user/providers-acp.md) agent, using local open models (Ollama, LM Studio, MLX, vLLM) or your existing approved cloud subscriptions.

## What you get

- **Bring Your Own Intelligence (BYOI).** Convene does not resell tokens or lock you to one AI vendor. It drives the approved local or cloud harnesses already installed on your execution host.
- **Every agent in one place.** Switch between models and harnesses per thread, from local open models on your own hardware to approved cloud providers.
- **Parallel workstreams with human review.** Run patch reviews, access checks, and draft audit narratives side by side with distinct scopes, cited sources, and explicit human approval gates. *(Parallel threads organize context; they do not provide OS-level filesystem isolation or safe simultaneous writes to the same file.)*
- **Remote ready over web and SSH.** Keep files, credentials, and local GPU/MLX models on a dedicated Linux or macOS host and access the Convene workspace from any desktop or mobile browser over Tailscale, LAN, or SSH port forwarding ([remote access](./docs/user/remote-access.md)).
- **Works on any folder, plus optional Convene Vault.** Open any ordinary local folder immediately, or pair Convene with a plain-Markdown [Convene Vault](https://agentivlabs.ai/vault.html) for reusable roles, lanes, and QA workflows. *(Markdown workflow rules guide teams; they do not replace OS access controls or human compliance authority.)*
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

Then enable and refresh the provider in **Settings -> Providers**. See [Pi provider guide](./docs/user/providers-pi.md) and the [full provider matrix](./docs/convene-install-and-operator-guide.md#provider-setup) for Codex, Claude Code, OpenCode, Antigravity, and ACP setup. *(Context read during a thread is sent to whichever harness and model you select; verify local-only setups with external egress blocked before using restricted records.)*

## Try the sample

This repository includes a ready-to-open, entirely fictional three-file sample at [`examples/firewall-review/`](./examples/firewall-review/) (`assets.csv`, `change-tickets.csv`, and `fw-001-patch-verification-2026-12-09.txt`). No shell commands or Vault are required on macOS, Windows, or Linux:

1. In Convene, choose **Add project -> Local folder** and select [`examples/firewall-review/`](./examples/firewall-review/).
2. Start a thread in **Supervised** mode and ask:
   > Using only the files in this folder, tell me which firewall has an evidenced firmware update, which has an open evidence gap, who the hands-on contact is, and cite the exact filenames and ticket IDs (including any device verification file on disk). Do not modify any files.
3. **Expected result:** The assistant confirms `FW-001` (`CHG-1001`, `2026-12-09`, firmware `7.4.3-hf2`) is backed by `fw-001-patch-verification-2026-12-09.txt`; flags `FW-002` (`CHG-1002`) as an open evidence gap with no verification file on disk; distinguishes hands-on contact `J. Patel` (`+1 (503) 555-0110`) from accountable owner `E. Alvarez`; and modifies no files.
4. **Follow-up:** Ask *"Draft a short follow-up request to J. Patel asking for the missing verification record on CHG-1002; do not send anything"* to test multi-turn continuity.

## "Wait, what are you selling me?"

Convene itself is free, open-source software maintained by **Agentiv Labs** ([agentivlabs.ai](https://agentivlabs.ai) · [Editions](https://agentivlabs.ai/editions.html)). Any organization can build and run Convene independently with zero service contract.

Convene grew out of real electric-utility operational and NERC CIP compliance work where teams needed source-cited evidence, local model options, and multi-workstream coordination without vendor lock-in. Organizations that want discovery-led implementation, private industry-specific Vault customization, or onsite team training can work with Agentiv Labs ([sean@agentivlabs.ai](mailto:sean@agentivlabs.ai)). Enterprise SSO, RBAC, and centralized audit controls are planned commercial **Convene Enterprise** scope and are not built in this revision.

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

- **Security disclosures:** Report Convene security issues privately to [sean@agentivlabs.ai](mailto:sean@agentivlabs.ai). See [`SECURITY.md`](./SECURITY.md).
- **Contributions:** Keep changes focused and reproducible, and run `vp run check:changed` before submitting. See [`CONTRIBUTING.md`](./CONTRIBUTING.md).

## License and attribution

Convene is licensed under the [MIT License](./LICENSE), with Convene modifications and additions copyrighted by Agentiv Labs and the original upstream copyright notice preserved verbatim.

Convene is an unofficial fork of T3 Code (https://github.com/pingdotgg/t3code), maintained independently by Agentiv Labs. It is not affiliated with, sponsored by, or endorsed by T3 Tools Inc. Upstream trademark and fork boundaries are retained for reference in [TRADEMARK.md](./TRADEMARK.md).
