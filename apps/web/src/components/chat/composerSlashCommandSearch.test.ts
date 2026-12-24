import { describe, expect, it } from "vite-plus/test";

import type { ComposerCommandItem } from "./ComposerCommandMenu";
import {
  searchSlashCommandItems,
  slashCommandItemsForPromptPosition,
} from "./composerSlashCommandSearch";

type SlashItem = Extract<
  ComposerCommandItem,
  { type: "slash-command" | "provider-slash-command" | "skill" }
>;

const BUILT_IN_ITEMS: SlashItem[] = [
  {
    id: "slash:model",
    type: "slash-command",
    command: "model",
    label: "/model",
    description: "Switch response model for this thread",
  },
  {
    id: "slash:reports",
    type: "slash-command",
    command: "reports",
    label: "/reports",
    description: "Browse the 37 NERC CIP Vault report choices",
  },
  {
    id: "slash:side",
    type: "slash-command",
    command: "side",
    label: "/side",
    description: "Ask a side question in a new side chat",
  },
  {
    id: "slash:btw",
    type: "slash-command",
    command: "btw",
    label: "/btw",
    description: "Same as /side",
  },
  {
    id: "slash:fork",
    type: "slash-command",
    command: "fork",
    label: "/fork",
    description: "Fork from the last response",
  },
  {
    id: "slash:clear",
    type: "slash-command",
    command: "clear",
    label: "/clear",
    description: "Start a fresh session; earlier messages stay visible",
  },
];

describe("composerSlashCommandSearch", () => {
  it("shows both /reports and /clear at prompt start and hides prompt-start commands mid-message", () => {
    const atStart = slashCommandItemsForPromptPosition(BUILT_IN_ITEMS, true);
    expect(atStart.map((item) => item.label)).toEqual([
      "/model",
      "/reports",
      "/side",
      "/btw",
      "/fork",
      "/clear",
    ]);

    const midMessage = slashCommandItemsForPromptPosition(BUILT_IN_ITEMS, false);
    expect(midMessage.map((item) => item.label)).toEqual(["/model"]);
  });

  it("ranks /reports and /clear cleanly without interfering with each other", () => {
    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "").map((item) => item.label)).toEqual([
      "/model",
      "/reports",
      "/side",
      "/btw",
      "/fork",
      "/clear",
    ]);

    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "rep")[0]?.label).toBe("/reports");
    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "reports")[0]?.label).toBe("/reports");
    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "clear")[0]?.label).toBe("/clear");
    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "cl")[0]?.label).toBe("/clear");
    expect(searchSlashCommandItems(BUILT_IN_ITEMS, "nerc")[0]?.label).toBe("/reports");
  });
});
