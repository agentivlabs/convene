import type { APIRoute } from "astro";

import { RELEASES_URL, SOURCE_URL } from "../lib/releases";
import { absoluteUrl, SITE_TAGLINE } from "../lib/seo";

// https://llmstxt.org: a plain index that tells AI agents which domain and links are official.
export const GET: APIRoute = () => {
  const body = `# T3 Code

> ${SITE_TAGLINE}. T3 Code is free, MIT-licensed, and built by T3 Tools Inc. It runs Claude Code, Codex, Grok Build, Muse Code, OpenCode, Antigravity, and other coding agents from one desktop, web, and mobile app.

Convene is currently available from source. If no matching release has been published, follow the build instructions at ${SOURCE_URL}.

## Official links

- [Documentation](${absoluteUrl("/docs")}): the user guide; its own index for agents is ${absoluteUrl("/docs/llms.txt")}
- [Build Convene from source](${SOURCE_URL})
- [Web app](https://app.t3.codes): connect to a T3 Code server from a browser
- [Source code](https://github.com/agentivlabs/convene): the MIT-licensed repository
- [Releases](${RELEASES_URL}): release builds and changelogs

## Policies

- [Security policy](${absoluteUrl("/security-policy")})
- [Privacy policy](${absoluteUrl("/privacy-policy")})
- [Terms of service](${absoluteUrl("/terms-of-service")})
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
