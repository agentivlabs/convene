import "./installOfflineFetch";
import "./initGt";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import React from "react";
import ReactDOM from "react-dom/client";

import { __setClientSettingsForTests } from "../../src/hooks/useSettings";
import { WorkspaceDemoApp, createDemoRouter } from "./WorkspaceDemoApp";

__setClientSettingsForTests({
  ...DEFAULT_CLIENT_SETTINGS,
  onboardingCompletedAt: "2026-05-12T00:00:00.000Z",
  sideThreadOpenTarget: "main",
  threadDetailsItems: { openIn: false },
});

const router = createDemoRouter();

void router.load().then(() => {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <WorkspaceDemoApp router={router} />
    </React.StrictMode>,
  );
});
