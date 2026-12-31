import { settlePromise } from "@t3tools/client-runtime/state/runtime";
import type { ComponentProps } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Folders, History, Workflow } from "lucide-react";

import { SidebarThreadHeader as ThreadHeader } from "../../../src/components/sidebar/SidebarThreadHeader";
import {
  SidebarProjectFolderHeader as FolderHeader,
  sidebarFolderRowId,
} from "../../../src/components/sidebar/SidebarProjectFolderHeader";
import { Toggle, ToggleGroup } from "../../../src/components/ui/toggle-group";
import { SidebarMenuButton, useSidebar } from "../../../src/components/ui/sidebar";
import { persistClientSettingsPatch, useClientSettings } from "../../../src/hooks/useSettings";
import { readLocalApi } from "../../../src/localApi";
import { baselineId, isWorkspaceLayout } from "../cip-010/fixtures";

export { SidebarHeaderIconButton } from "../../../src/components/sidebar/SidebarThreadHeader";
export { sidebarFolderRowId };

export function SidebarThreadHeader(props: ComponentProps<typeof ThreadHeader>) {
  const grouped = useClientSettings((settings) => settings.boringSidebarEnabled);
  if (!isWorkspaceLayout) return <ThreadHeader {...props} />;
  return (
    <>
      <ThreadHeader {...props} hasProjects={false} showNewThreadInProjectHint={false} />
      <div className="@container mx-1 mt-2">
        <ToggleGroup
          className="w-full"
          aria-label="Thread organization"
          size="sm"
          value={[grouped ? "workspaces" : "recent"]}
          onValueChange={([view]) => {
            if (view)
              void persistClientSettingsPatch({ boringSidebarEnabled: view === "workspaces" }, () =>
                Promise.resolve(),
              );
          }}
        >
          <Toggle className="flex-auto @min-[16rem]:flex-1" value="workspaces">
            <Folders className="hidden @min-[16rem]:block" />
            Workspaces
          </Toggle>
          <Toggle className="flex-auto @min-[16rem]:flex-1" value="recent">
            <History className="hidden @min-[16rem]:block" />
            Recent
          </Toggle>
        </ToggleGroup>
      </div>
    </>
  );
}

export function SidebarProjectFolderHeader(props: ComponentProps<typeof FolderHeader>) {
  const navigate = useNavigate();
  const active = useLocation({ select: (location) => location.pathname === "/" });
  const { setOpenMobile } = useSidebar();
  if (!isWorkspaceLayout) return <FolderHeader {...props} />;

  const hasWorkflow = props.group.id === baselineId;
  const folderRow = sidebarFolderRowId(props.group.projectKey);
  function openWorkflows() {
    setOpenMobile(false);
    void navigate({ to: "/" });
  }
  const showMenu: typeof props.onContextMenu = (group, position, source) => {
    const api = readLocalApi();
    if (!api) return;
    void settlePromise(() =>
      api.contextMenu.show(
        [
          ...(hasWorkflow ? [{ id: "workflows", label: "Open workflows" }] : []),
          { id: "new", label: "New thread in workspace" },
          { id: "toggle", label: props.collapsed ? "Expand workspace" : "Collapse workspace" },
        ],
        position,
        source,
      ),
    ).then((action) => {
      if (action._tag === "Failure") return;
      if (action.value === "workflows") openWorkflows();
      if (action.value === "new") props.onNewThread(group);
      if (action.value === "toggle") props.onToggle(group);
    });
  };

  return (
    <>
      <FolderHeader {...props} onContextMenu={showMenu} />
      {hasWorkflow && !props.collapsed && (
        <li className="ms-5 list-none">
          <SidebarMenuButton
            data-sidebar-row={folderRow + ":workflows"}
            data-sidebar-parent={folderRow}
            isActive={active}
            onClick={openWorkflows}
          >
            <Workflow className="size-4 text-indigo-600" /> Workflows
          </SidebarMenuButton>
        </li>
      )}
    </>
  );
}
