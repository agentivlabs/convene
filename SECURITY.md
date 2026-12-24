# Security Policy

Convene is maintained by Agentiv Labs as an unofficial fork of the MIT-licensed T3 Code project.

## Reporting a Vulnerability in Convene

Please report security vulnerabilities in Convene privately by email to **[security@agentivlabs.ai](mailto:security@agentivlabs.ai)**.

Include:

- A clear description of the issue and the affected component (server, browser workspace, SSH environment manager, or build script).
- Steps to reproduce or a minimal proof of concept.
- The Convene version or commit hash and platform details.

Please do not open public GitHub issues for undisclosed security vulnerabilities.

## Upstream T3 Code Vulnerabilities

Do **not** send Convene-specific reports to upstream T3 Code contacts. If a vulnerability reproduces in unmodified upstream T3 Code (`github.com/pingdotgg/t3code`), report it directly through upstream T3 Code's own security reporting channel.

## Security Model Summary

A Convene server runs as an OS user and is intentionally **not** a sandbox: it spawns configured AI harnesses and terminal sessions with that OS user's permissions. Security boundaries govern who can pair with and access a server, which capabilities a session holds, and keeping local secrets out of logs and shared output.
