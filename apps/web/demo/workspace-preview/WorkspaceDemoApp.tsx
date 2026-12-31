import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { ThreadId } from "@t3tools/contracts";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useNavigate,
  useLocation,
  Link,
} from "@tanstack/react-router";
import { useState } from "react";
import { GTProvider } from "gt-react";

import {
  OpenSourceLicensesPanel,
  OpenSourceLicensesRow,
} from "../../src/components/settings/OpenSourceLicenses";
import { AppSidebarLayout } from "../../src/components/AppSidebarLayout";
import { startMainAppLocationTracking } from "../../src/components/sidebar/mainAppLocation";
import { ThreadRouteView } from "../../src/components/ThreadRouteView";
import { Badge } from "../../src/components/ui/badge";
import { Button } from "../../src/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../src/components/ui/empty";
import { SharedTooltipProvider } from "../../src/components/ui/shared-tooltip";
import { SidebarInset } from "../../src/components/ui/sidebar";
import { AnchoredToastProvider, ToastProvider } from "../../src/components/ui/toast";
import { WorkspacePageHeader } from "../../src/components/WorkspacePageHeader";
import { DraftId, useComposerDraftStore } from "../../src/composerDraftStore";
import { useShownThreadRouteTarget } from "../../src/hooks/useShownThreadRouteTarget";
import { AppAtomRegistryProvider } from "../../src/rpc/atomRegistry";
import { RunThread, Workspace } from "./cip-010/Workspace";
import {
  baselineId,
  isCipDemo,
  isCurrentLayout,
  isWorkspaceLayout,
  runs,
} from "./cip-010/fixtures";
import { DemoNewConversationDialog } from "./DemoNewConversationDialog";
import {
  OFFLINE_DEFAULT_MODEL,
  OFFLINE_DEFAULT_PROJECT_ID,
  OFFLINE_ENVIRONMENT_ID,
} from "./offlineDataset";

const OFFLINE_LANDING_DRAFT_ID = DraftId.make("draft-convene-landing");
const OFFLINE_LANDING_DRAFT_THREAD_ID = ThreadId.make("thread-draft-convene-landing");
const returnLabel = isWorkspaceLayout ? "Back to workspace" : "Back to conversation";
const DEFAULT_LANDING_PATH = `/draft/${OFFLINE_LANDING_DRAFT_ID}`;

function ensureLandingDraft(): DraftId {
  const store = useComposerDraftStore.getState();
  const projectRef = scopeProjectRef(
    OFFLINE_ENVIRONMENT_ID,
    isCipDemo ? baselineId : OFFLINE_DEFAULT_PROJECT_ID,
  );
  if (store.getDraftSession(OFFLINE_LANDING_DRAFT_ID) === null) {
    store.setProjectDraftThreadId(projectRef, OFFLINE_LANDING_DRAFT_ID, {
      threadId: OFFLINE_LANDING_DRAFT_THREAD_ID,
      envMode: "local",
    });
    store.setModelSelection(OFFLINE_LANDING_DRAFT_ID, OFFLINE_DEFAULT_MODEL);
  }
  return OFFLINE_LANDING_DRAFT_ID;
}

function DemoRootLayout() {
  return (
    <ToastProvider>
      <AnchoredToastProvider>
        <SharedTooltipProvider>
          <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
            <div
              role="status"
              data-testid="offline-demo-banner"
              className="flex h-7 shrink-0 items-center justify-between gap-3 border-b border-border bg-muted/50 px-3 text-xs text-muted-foreground"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant="outline" size="sm">
                  Offline preview
                </Badge>
                <span
                  className={
                    isCipDemo
                      ? "hidden font-medium text-foreground sm:block"
                      : "truncate font-medium text-foreground"
                  }
                >
                  {isWorkspaceLayout
                    ? "Workspace proposal"
                    : isCurrentLayout
                      ? "Current layout"
                      : "Demo data, offline preview"}
                </span>
              </div>
              {isCipDemo ? (
                <div className="flex items-center gap-4">
                  <span className="hidden md:inline">Fictional records · Runs reset on reload</span>
                  <a
                    className="shrink-0 font-medium text-indigo-700 hover:underline"
                    href={isCurrentLayout ? "?layout=workspaces" : "?layout=current"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {isCurrentLayout ? "View proposal" : "View current layout"} ↗
                  </a>
                </div>
              ) : (
                <span className="hidden shrink-0 sm:inline">
                  Sample workspace · Live sending disabled · No real accounts
                </span>
              )}
            </div>

            <div className="workspace-demo-shell min-h-0 flex-1 overflow-hidden">
              <AppSidebarLayout showSidebar>
                <Outlet />
              </AppSidebarLayout>
            </div>
          </div>
          <DemoNewConversationDialog />
        </SharedTooltipProvider>
      </AnchoredToastProvider>
    </ToastProvider>
  );
}

function DemoChatLayout() {
  const { shownTarget, modalOpen } = useShownThreadRouteTarget();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const selected =
    isWorkspaceLayout && shownTarget?.kind === "server"
      ? runs.find((run) => run.spec.id === shownTarget.threadRef.threadId)
      : undefined;
  if (selected) {
    const id = selected.spec.id;
    return (
      <>
        <RunThread
          key={id}
          run={selected}
          savedNote={notes[id] ?? ""}
          onSave={(note) => setNotes((previous) => ({ ...previous, [id]: note }))}
        />
        {modalOpen && <Outlet />}
      </>
    );
  }
  return (
    <>
      {shownTarget ? (
        <div className="workspace-demo-chat-pane flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <ThreadRouteView target={shownTarget} background={modalOpen} />
          <div
            role="note"
            data-testid="offline-composer-notice"
            className="flex shrink-0 items-center justify-center border-t border-border/60 bg-background px-4 py-1.5 text-xs text-muted-foreground"
          >
            Offline preview: type a draft above. Live sending is disabled with no backend or
            accounts connected.
          </div>
        </div>
      ) : modalOpen ? (
        <SidebarInset className="h-dvh" />
      ) : (
        <Outlet />
      )}
      {modalOpen ? <Outlet /> : null}
    </>
  );
}

function DemoOfflineSectionNotice({ title }: { readonly title: string }) {
  const navigate = useNavigate();
  return (
    <SidebarInset role="main" className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <WorkspacePageHeader electron={false} className="border-b border-border">
        <span className="text-sm font-medium text-foreground">{title}</span>
      </WorkspacePageHeader>
      <Empty className="flex-1">
        <EmptyHeader className="max-w-md">
          <EmptyTitle>{title} unavailable in offline preview</EmptyTitle>
          <EmptyDescription>
            This static file previews the main workspace, sidebar, and conversation window with
            sample data only.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            size="sm"
            onClick={() =>
              void navigate(
                isWorkspaceLayout
                  ? { to: "/" }
                  : { to: "/draft/$draftId", params: { draftId: ensureLandingDraft() } },
              )
            }
          >
            {returnLabel}
          </Button>
        </EmptyContent>
      </Empty>
    </SidebarInset>
  );
}

function DemoSettingsPage() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const licenses = pathname === "/settings/open-source-licenses";
  if (!licenses && pathname !== "/settings" && pathname !== "/settings/about") {
    return <DemoOfflineSectionNotice title="Settings" />;
  }
  return (
    <SidebarInset role="main" className="h-dvh min-h-0 overflow-y-auto">
      <WorkspacePageHeader electron={false} className="border-b border-border">
        <Link to="/settings/about">About</Link>
        <Link to="/">{returnLabel}</Link>
      </WorkspacePageHeader>
      {licenses ? <OpenSourceLicensesPanel /> : <OpenSourceLicensesRow />}
    </SidebarInset>
  );
}

function DemoUsagePage() {
  return <DemoOfflineSectionNotice title="Usage" />;
}

function DemoNotFound() {
  return <DemoOfflineSectionNotice title="Workspace page" />;
}

const rootRoute = createRootRoute({
  component: DemoRootLayout,
  notFoundComponent: DemoNotFound,
});

const chatLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "/_chat",
  component: DemoChatLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/",
  ...(isWorkspaceLayout ? { component: Workspace } : {}),
  beforeLoad: () => {
    if (isWorkspaceLayout) return;
    throw redirect({
      to: "/draft/$draftId",
      params: { draftId: ensureLandingDraft() },
      replace: true,
    });
  },
});

const threadRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/$environmentId/$threadId",
});

const draftRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/draft/$draftId",
});

const settingsRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/settings",
  component: DemoSettingsPage,
});

const settingsSplatRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/settings/$",
  component: DemoSettingsPage,
});

const usageRoute = createRoute({
  getParentRoute: () => chatLayoutRoute,
  path: "/usage",
  component: DemoUsagePage,
});

const demoRouteTree = rootRoute.addChildren([
  chatLayoutRoute.addChildren([
    indexRoute,
    threadRoute,
    draftRoute,
    settingsRoute,
    settingsSplatRoute,
    usageRoute,
  ]),
]);

export function createDemoRouter() {
  if (!isCipDemo) ensureLandingDraft();
  const history = createMemoryHistory({
    initialEntries: [
      isWorkspaceLayout
        ? "/"
        : isCurrentLayout
          ? `/${OFFLINE_ENVIRONMENT_ID}/${runs[0]!.spec.id}`
          : DEFAULT_LANDING_PATH,
    ],
  });
  const router = createRouter({
    routeTree: demoRouteTree,
    history,
    defaultPreload: false,
  });
  startMainAppLocationTracking(router);
  return router;
}

export function WorkspaceDemoApp({
  router,
}: {
  readonly router: ReturnType<typeof createDemoRouter>;
}) {
  return (
    <GTProvider>
      <AppAtomRegistryProvider>
        <RouterProvider router={router} />
      </AppAtomRegistryProvider>
    </GTProvider>
  );
}
