import "./installOfflineFetch";
import "./initGt";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import React from "react";
import ReactDOM from "react-dom/client";

import { isCipDemo, isWorkspaceLayout } from "./cip-010/fixtures";
import { __setClientSettingsForTests } from "../../src/hooks/useSettings";
import { WorkspaceDemoApp, createDemoRouter } from "./WorkspaceDemoApp";

__setClientSettingsForTests({
  ...DEFAULT_CLIENT_SETTINGS,
  ...(isWorkspaceLayout
    ? { boringSidebarEnabled: true, sidebarProjectSortOrder: "manual" as const }
    : {}),
  onboardingCompletedAt: "2026-05-12T00:00:00.000Z",
  sideThreadOpenTarget: "main",
  threadDetailsItems: {
    openIn: false,
    ...(isWorkspaceLayout
      ? {
          workspace: false,
          branch: false,
          changes: false,
          repositories: false,
          scripts: false,
          servers: false,
        }
      : {}),
  },
});

if (isCipDemo) {
  document.title = "Convene · CIP-010 Baseline Management";
}

const router = createDemoRouter();

void router.load().then(() => {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <WorkspaceDemoApp router={router} />
    </React.StrictMode>,
  );
});
