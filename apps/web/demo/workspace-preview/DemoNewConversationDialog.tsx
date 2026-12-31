import { scopeProjectRef } from "@t3tools/client-runtime/environment";

import {
  dispatchCommandPalette,
  useCommandPaletteMount,
  useCommandPaletteStore,
} from "../../src/commandPaletteStore";
import { ProjectFavicon } from "../../src/components/ProjectFavicon";
import { Button } from "../../src/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../../src/components/ui/dialog";
import { useNewThreadHandler } from "../../src/hooks/useHandleNewThread";
import { useProjects } from "../../src/state/entities";
import { isWorkspaceLayout } from "./cip-010/fixtures";

export function DemoNewConversationDialog() {
  useCommandPaletteMount();
  const open = useCommandPaletteStore((state) => state.open);
  const openIntent = useCommandPaletteStore((state) => state.openIntent);
  const projects = useProjects();
  const handleNewThread = useNewThreadHandler();

  const close = () => {
    dispatchCommandPalette({ _tag: "SetOpen", open: false });
  };

  const isAddProject = openIntent?.kind === "add-project";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close();
      }}
    >
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isWorkspaceLayout
              ? "Choose a workspace"
              : isAddProject
                ? "Add project (offline preview)"
                : "New conversation"}
          </DialogTitle>
          <DialogDescription>
            {isWorkspaceLayout
              ? "Start a draft thread in a sample workspace."
              : isAddProject
                ? "Adding local folders requires a connected desktop or server host. Choose a sample project below to open a draft conversation."
                : "Choose a sample project to start a local draft conversation."}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-col gap-1.5">
            {projects.map((project) => (
              <Button
                key={`${project.environmentId}:${project.id}`}
                variant="outline"
                className="h-auto justify-start gap-2.5 px-3 py-2 text-left"
                onClick={() => {
                  close();
                  void handleNewThread(scopeProjectRef(project.environmentId, project.id));
                }}
              >
                <ProjectFavicon project={project} className="size-4 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">
                    {project.title}
                  </span>
                  {!isWorkspaceLayout && (
                    <span className="truncate text-xs font-normal text-muted-foreground">
                      {project.workspaceRoot}
                    </span>
                  )}
                </span>
              </Button>
            ))}
          </div>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
