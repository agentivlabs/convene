# Workspaces for recurring compliance reviews

This offline example opens Convene with threads grouped by workspace. A reviewer can return to the same procedure each month, reuse a library of operational reasons, and keep the results of each run together.

## Open the example

After [setting up the repository](../../../../../docs/operations/00_development.md), run these commands from the repository root.

```sh
cd apps/web
vp build --mode cip-010 --config demo/workspace-preview/vite.config.ts
node demo/workspace-preview/inline-demo.mjs
```

Open `demo/workspace-preview/dist/Convene-workspace-light-providers-logo.html` in a browser. **View current layout** opens the same starting threads in the existing layout. Within the proposal, switch between **Workspaces** and **Recent** to reorganize the list without losing your place.

## Try a review

1. In **CIP-010 Baseline Management**, open **Justification library**. Both the gateway and historian use HTTPS on TCP 443 for different reasons. Only the gateway has a reason for TCP 8443.
2. In **Workflows**, run **Ports & services justifications** for December 2026 and all assets. Four observations match the baseline and library. The historian's TCP 8443 is absent from both the baseline and November inventory and needs a reviewer.
3. Save a fictional note and export the Markdown draft. Select **Run again** to create a separate thread, then reopen the first run to see its note.
4. Return to **Workflows** and narrow the scope to the gateway or compare with November. The previous runs stay in the same workspace.

The example uses fictional records in memory. Reloading clears new runs and notes. It compares the supplied inventory with a baseline and suggests reasons by role, protocol, port and service. It never connects to equipment, authorizes changes or determines compliance. Other workspaces contain sample conversations only.

## About the example

[CIP-010-4, Table R1, part 1.1.4](https://www.nerc.com/globalassets/standards/reliability-standards/cip/cip-010-4.pdf#page=6) covers logical network-accessible ports in the baseline. The related question of which ports are needed comes from [CIP-007-6, Table R1, part 1.1](https://www.nerc.com/globalassets/standards/reliability-standards/cip/cip-007-6.pdf#page=7). The monthly intervals and justification library are choices for this walkthrough.
