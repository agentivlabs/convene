import { EnvironmentId, type EditorId } from "@t3tools/contracts";
import { describe, expect, it, vi } from "vite-plus/test";

import { useFileContextMenu } from "./fileContextMenu";
import type { RemoteOpenResolution } from "./remoteOpen";

const state = vi.hoisted(() => ({
  config: {
    availableEditors: ["vscode", "vscode-insiders", "cursor", "file-manager"] as EditorId[],
    shellRevealInFileManager: true,
    shellRevealInFileManagerKind: "files",
    environment: { platform: { os: "linux" } },
  },
  remoteEditors: ["vscode", "vscode-insiders", "cursor"] as EditorId[],
  remoteOpen: { state: { mode: "local-exec" }, isResolved: true } as RemoteOpenResolution,
  openInEditor: vi.fn(async () => ({ _tag: "Success" })),
  openRemoteEditorUrl: vi.fn(async (_url: string) => true),
}));

vi.mock("@effect/atom-react", () => ({
  useAtomValue: (_atom: unknown, select: (config: typeof state.config) => unknown) =>
    select(state.config),
}));
vi.mock("gt-react", async (importOriginal) => {
  const gt = await importOriginal<typeof import("gt-react")>();
  return { ...gt, useMessages: () => gt.mSource };
});
vi.mock(import("./state/session"), async (original) => ({
  ...(await original()),
  useEnvironmentScope: () => true,
}));
vi.mock("./editorMenuIcons", () => ({ useEditorMenuIcons: () => new Map() }));
vi.mock("./state/use-atom-command", () => ({ useAtomCommand: () => state.openInEditor }));
vi.mock(import("./remoteOpen"), async (original) => ({
  ...(await original()),
  useRemoteOpenResolution: () => state.remoteOpen,
  useRemoteCapableEditors: () => state.remoteEditors,
  openRemoteEditorUrl: state.openRemoteEditorUrl,
}));

const BASE_TARGET = {
  environmentId: EnvironmentId.make("environment-local"),
  filePath: "src/index.ts",
  workspaceRoot: "/workspace/project",
};

describe("useFileContextMenu", () => {
  it.each<[string, RemoteOpenResolution]>([
    ["remote-unavailable", { state: { mode: "remote-unavailable" }, isResolved: true }],
    ["unresolved", { state: { mode: "local-exec" }, isResolved: false }],
  ])("offers no open actions when remote open is %s", async (_mode, resolution) => {
    state.remoteOpen = resolution;
    state.openInEditor.mockClear();
    const menu = useFileContextMenu(BASE_TARGET.environmentId);

    expect(menu.buildItems(BASE_TARGET)).toEqual([]);
    await menu.activate("open", BASE_TARGET);
    await menu.activate("editor:vscode", BASE_TARGET);
    expect(state.openInEditor).not.toHaveBeenCalled();
  });

  it("preserves non-VS Code editors over SSH remote links and filters out VS Code", async () => {
    state.remoteEditors = ["vscode", "vscode-insiders", "cursor"];
    state.remoteOpen = {
      state: { mode: "remote-links", host: { kind: "ssh-alias", host: "box", username: "me" } },
      isResolved: true,
    };
    state.openInEditor.mockClear();
    state.openRemoteEditorUrl.mockClear();
    const menu = useFileContextMenu(BASE_TARGET.environmentId);

    expect(menu.buildItems(BASE_TARGET)).toEqual([
      {
        id: "open-with",
        label: "Open with",
        children: [{ id: "editor:cursor", label: "Cursor" }],
      },
    ]);
    await menu.activate("open", BASE_TARGET);
    await menu.activate("editor:vscode", BASE_TARGET);
    await menu.activate("editor:vscode-insiders", BASE_TARGET);
    await menu.activate("editor:cursor", BASE_TARGET);
    await menu.activate("editor:cursor", { ...BASE_TARGET, filePath: "src", isDirectory: true });
    expect(state.openInEditor).not.toHaveBeenCalled();
    expect(state.openRemoteEditorUrl.mock.calls).toEqual([
      ["cursor://vscode-remote/ssh-remote+me%40box/workspace/project/src/index.ts:1:1"],
      ["cursor://vscode-remote/ssh-remote+me%40box/workspace/project/src?windowId=_blank"],
    ]);
  });

  it("omits empty Open with submenu over SSH when only VS Code is reported", async () => {
    state.remoteEditors = ["vscode", "vscode-insiders"];
    state.remoteOpen = {
      state: { mode: "remote-links", host: { kind: "ssh-alias", host: "box", username: "me" } },
      isResolved: true,
    };
    state.openInEditor.mockClear();
    state.openRemoteEditorUrl.mockClear();
    const menu = useFileContextMenu(BASE_TARGET.environmentId);

    expect(menu.buildItems(BASE_TARGET)).toEqual([]);
    await menu.activate("editor:vscode", BASE_TARGET);
    await menu.activate("editor:vscode-insiders", BASE_TARGET);
    expect(state.openInEditor).not.toHaveBeenCalled();
    expect(state.openRemoteEditorUrl).not.toHaveBeenCalled();
  });

  it("preserves non-VS Code Open with choices in local-exec while excluding VS Code", async () => {
    state.config.availableEditors = ["vscode", "vscode-insiders", "cursor", "file-manager"];
    state.remoteOpen = { state: { mode: "local-exec" }, isResolved: true };
    state.openInEditor.mockClear();
    const menu = useFileContextMenu(BASE_TARGET.environmentId);

    expect(menu.buildItems(BASE_TARGET)).toEqual([
      { id: "open", label: "Open", icon: "pencil" },
      { id: "reveal-in-folder", label: "Reveal in Files", icon: "folder-tree" },
      {
        id: "open-with",
        label: "Open with",
        children: [{ id: "editor:cursor", label: "Cursor" }],
      },
    ]);
    await menu.activate("open", BASE_TARGET);
    await menu.activate("editor:vscode", BASE_TARGET);
    await menu.activate("editor:vscode-insiders", BASE_TARGET);
    await menu.activate("editor:cursor", { ...BASE_TARGET, filePath: "report.txt:12" });
    expect(state.openInEditor.mock.calls).toEqual([
      [
        {
          environmentId: BASE_TARGET.environmentId,
          input: { cwd: "/workspace/project/src/index.ts", editor: "file-manager", position: {} },
        },
      ],
      [
        {
          environmentId: BASE_TARGET.environmentId,
          input: { cwd: "/workspace/project/report.txt:12", editor: "cursor", position: {} },
        },
      ],
    ]);
  });

  it("omits empty Open with submenu in local-exec when only VS Code exists", async () => {
    state.config.availableEditors = ["vscode", "vscode-insiders", "file-manager"];
    state.remoteOpen = { state: { mode: "local-exec" }, isResolved: true };
    state.openInEditor.mockClear();
    const menu = useFileContextMenu(BASE_TARGET.environmentId);

    expect(menu.buildItems(BASE_TARGET)).toEqual([
      { id: "open", label: "Open", icon: "pencil" },
      { id: "reveal-in-folder", label: "Reveal in Files", icon: "folder-tree" },
    ]);
    await menu.activate("editor:vscode", BASE_TARGET);
    await menu.activate("open", BASE_TARGET);
    expect(state.openInEditor.mock.calls).toEqual([
      [
        {
          environmentId: BASE_TARGET.environmentId,
          input: { cwd: "/workspace/project/src/index.ts", editor: "file-manager", position: {} },
        },
      ],
    ]);
  });
});
