# Product usage data and diagnostics

**Convene disables product usage telemetry by default.** Out of the box, Convene does **not** send usage events, crash reports, prompts, responses, file contents, or credentials to Agentiv Labs or to any upstream server.

## Product usage events (disabled by default)

In this Convene build, `AnalyticsService` ships with no default telemetry host or ingest key (`T3CODE_TELEMETRY_HOST` and `T3CODE_TELEMETRY_KEY` are unset by default), so no product usage events are transmitted unless an operator explicitly configures a self-hosted endpoint.

If you choose to point Convene at your own telemetry receiver by setting both `T3CODE_TELEMETRY_HOST` and `T3CODE_TELEMETRY_KEY`, you can still force telemetry off at any time:

- **Server / CLI:** Set `T3CODE_TELEMETRY_ENABLED=false` or `DO_NOT_TRACK=1` before starting (`DO_NOT_TRACK=1` takes precedence). CI environments (`CI`, `GITHUB_ACTIONS`, `GITLAB_CI`, `JENKINS_URL`) disable telemetry unless `T3CODE_TELEMETRY_ENABLED=true`.
- **Desktop app:** Export `T3CODE_TELEMETRY_ENABLED=false` or `DO_NOT_TRACK=1` in your shell profile (macOS/Linux) or user environment variables (Windows) and restart.
- **Managed policy:** Administrators can set `"telemetry": false` in [managed policy](./managed-policy.md#other-capabilities).

## Upstream agent feedback & relay diagnostics

Upstream T3 Connect relay credentials and the upstream **Agent feedback** UI are removed from this Convene build. OpenTelemetry trace export stays disabled unless you explicitly configure your own receiver below (and can also be forced off with `T3CODE_OTEL_SDK_DISABLED` / `OTEL_SDK_DISABLED`).

## Export diagnostics to your own OpenTelemetry receiver

Open **Settings -> Maintenance -> Diagnostics** (per environment) and enter your own OTLP HTTP endpoints (for example, `http://localhost:4318/v1/traces`), save, and restart the server. Use **Test** to verify connectivity.

`T3CODE_OTLP_*_URL` and standard `OTEL_EXPORTER_OTLP_*` environment variables override saved settings (use `T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL=http/protobuf` or the standard `OTEL_EXPORTER_OTLP_*` equivalents for auth and protobuf). Saved endpoints are sent without headers unless configured via environment variables.
