# Updating Convene

No Convene release has been published yet. To update a source build, update your checkout, [rebuild from source](https://github.com/agentivlabs/convene#from-source), then restart `node apps/server/dist/bin.mjs serve` with the same flags and data directory. The npm package named `t3` belongs to upstream T3 Code.

Binary updates require a matching [Convene release](https://github.com/agentivlabs/convene/releases) or an explicitly configured mirror. A track switch is blocked if the target release’s database compatibility cannot be verified.

## Update connected servers

The sidebar’s **Update** action can update eligible servers and providers together. Review the machines listed before confirming. Restarting a server can interrupt active work. Hosts that do not identify Convene as their release source require a manual update.

For a Convene background service, choose **Update server** in **Settings → Environments** once the target release is available. For an installed binary, use that Convene executable with `update <version>` on the host. Keep the same `--base-dir` and use `service restart` with that executable if you deferred the restart. Check which executable you are running if T3 Code is also installed.

## Continue threads after restarts

**Settings → Maintenance → Continue threads after restarts** is enabled by default. After an update, crash, or reboot (once Convene starts again), supported active threads automatically resume—and threads waiting on subagents or monitors are woken and notified that background work stopped.

- Threads waiting for your approval/answer/secret—or archived, snoozed, or settled—are not auto-resumed.
- After 3 consecutive crash recoveries of an unfinished turn, the thread waits for your next message.
- Updating from V1? Read [Threads from older T3 Code versions](./thread-migration.md).

## Update providers

Open **Settings → Providers** and click **Update now** on individual providers or **Update all** across connected environments. Running chats keep using their current CLI until they end; new sessions and model catalogs refresh automatically. (Provider update checks in **Settings → Maintenance** must be enabled to fetch model catalog updates.)

Turn on **Automatically update provider CLIs** in **Settings → Providers → Advanced** to install compatible updates per environment when no agent is working or waiting for your approval. A new release is installed once it has been out for a day, and a failed update is retried once a day later (requires provider update checks).

## Mobile updates

In a mobile browser, reload the workspace after updating the server.

## Troubleshooting

- **Version mismatch**: Update whichever side (app or server) the connection notice names.
- **Failed update**: Retry once; confirm you updated the host machine (not just the client) and that only one server owns the T3 home directory.
