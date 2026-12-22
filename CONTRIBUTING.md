# Contributing to Convene

Convene is an open-source AI workspace maintained by Agentiv Labs as an unofficial fork of the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) project. Contributions and bug reports are welcome.

## Getting Started

1. Follow the setup instructions in [`README.md`](./README.md#install), the [Install, Platform & Operator Guide](./docs/convene-install-and-operator-guide.md#quick-start-from-source), and [`docs/operations/00_development.md`](./docs/operations/00_development.md).
2. Create a focused branch for a single fix or improvement.
3. Include tests and clear verification steps with your changes.

## Verification Before Opening a Pull Request

Run targeted checks and tests for the areas you changed:

```bash
vp run check:changed
vp run build
```

For UI changes, include before-and-after screenshots or clear verification notes in the pull request description.

## Licensing and Attribution

- All contributions to Convene are licensed under the [MIT License](./LICENSE).
- Keep upstream MIT copyright notices intact and respect upstream trademark boundaries described in [`TRADEMARK.md`](./TRADEMARK.md).
- Do not add upstream T3 Code telemetry, auto-update feeds, or T3 branding to Convene.

## Security Issues

Do not report security vulnerabilities in public issues or pull requests. See [`SECURITY.md`](./SECURITY.md).
