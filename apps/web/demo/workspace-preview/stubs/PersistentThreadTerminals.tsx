import type {
  EnvironmentId,
  ResolvedKeybindingsConfig,
  ScopedThreadRef,
  ThreadId,
} from "@t3tools/contracts";
import { memo } from "react";

import type { TerminalContextSelection } from "../../../src/lib/terminalContext";

export function preloadThreadTerminalDrawer(): void {}

export type PersistentTerminalLaunchContext = {
  readonly cwd: string;
  readonly worktreePath: string | null;
};

interface PersistentThreadTerminalDrawerProps {
  threadRef: { environmentId: EnvironmentId; threadId: ThreadId };
  threadId: ThreadId;
  active: boolean;
  composerHeight: number;
  launchContext: PersistentTerminalLaunchContext | null;
  onTerminalOpenChange: (open: boolean) => void;
  toggleShortcutLabel: string | undefined;
  splitShortcutLabel: string | undefined;
  splitVerticalShortcutLabel: string | undefined;
  newShortcutLabel: string | undefined;
  closeShortcutLabel: string | undefined;
  keybindings: ResolvedKeybindingsConfig;
  onAddTerminalContext: (selection: TerminalContextSelection) => void;
}

export const PersistentThreadTerminalDrawer = memo(function PersistentThreadTerminalDrawer(
  _props: PersistentThreadTerminalDrawerProps,
) {
  return null;
});

export interface PersistentThreadTerminalPanelProps {
  readonly threadRef: ScopedThreadRef;
  readonly surface: unknown;
  readonly visible: boolean;
  readonly launchContext: PersistentTerminalLaunchContext | null;
  readonly toggleShortcutLabel: string | undefined;
  readonly splitShortcutLabel: string | undefined;
  readonly splitVerticalShortcutLabel: string | undefined;
  readonly newShortcutLabel: string | undefined;
  readonly closeShortcutLabel: string | undefined;
  readonly keybindings: ResolvedKeybindingsConfig;
  readonly onAddTerminalContext: (selection: TerminalContextSelection) => void;
  readonly onClose: () => void;
}

export const PersistentThreadTerminalPanel = memo(function PersistentThreadTerminalPanel(
  _props: PersistentThreadTerminalPanelProps,
) {
  return null;
});

export function RightPanelTerminalReconciler(_props: { threadRef: ScopedThreadRef }) {
  return null;
}
