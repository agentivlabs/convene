import { type LegendListRef } from "@legendapp/list/react";
import { EnvironmentId, MessageId } from "@t3tools/contracts";
import { createRef, type ComponentProps, type ReactElement } from "react";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { MessagesTimeline } from "./MessagesTimeline";

const ENVIRONMENT_ID = EnvironmentId.make("environment-local");
const CREATED_AT = "2026-03-17T19:12:28.000Z";

type TimelineProps = ComponentProps<typeof MessagesTimeline>;
type Entry = TimelineProps["timelineEntries"][number];

function baseProps(): Omit<TimelineProps, "timelineEntries"> {
  return {
    isWorking: false,
    listRef: createRef<LegendListRef | null>(),
    latestRun: null,
    turnDiffSummaries: [],
    runs: [],
    routeThreadKey: `environment-local:copy-on-select-${Math.random().toString(36).slice(2)}`,
    onOpenThread: () => {},
    onForkFromRun: async () => {},
    supportsConversationRollback: false,
    onRevertToTurnCount: () => {},
    isRevertingCheckpoint: false,
    onImageExpand: () => {},
    activeThreadEnvironmentId: ENVIRONMENT_ID,
    markdownCwd: undefined,
    resolvedTheme: "light",
    timestampFormat: "locale",
    workspaceRoot: undefined,
    anchorMessageId: null,
    onAnchorReady: () => {},
    onAnchorSizeChanged: () => {},
    contentInsetEndAdjustment: 0,
    emptyPlaceholderInset: 0,
    liveFollowEnabled: true,
    onIsAtEndChange: () => {},
  };
}

function makeMessage(text: string, role: "user" | "assistant", id: string): Entry {
  return {
    id: `entry-${id}`,
    kind: "message",
    createdAt: CREATED_AT,
    message: {
      id: MessageId.make(id),
      role,
      text,
      runId: null,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
      streaming: false,
    },
  };
}

function findTextNode(root: Node, snippet: string): Text {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if ((node.textContent ?? "").includes(snippet)) {
      return node as Text;
    }
  }
  throw new Error(`Missing text node containing: ${snippet}`);
}

function setDomSelection(
  startNode: Node,
  startOffset: number,
  endNode: Node,
  endOffset: number,
): Selection {
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
  return selection;
}

function simulateDragSelect({
  target,
  startNode,
  startOffset,
  endNode,
  endOffset,
  button = 0,
  detail = 1,
}: {
  readonly target: Element;
  readonly startNode: Node;
  readonly startOffset: number;
  readonly endNode: Node;
  readonly endOffset: number;
  readonly button?: number;
  readonly detail?: number;
}): Selection {
  target.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      button,
      isPrimary: true,
      pointerType: "mouse",
    }),
  );
  const selection = setDomSelection(startNode, startOffset, endNode, endOffset);
  window.dispatchEvent(
    new PointerEvent("pointerup", {
      bubbles: true,
      cancelable: true,
      button,
      isPrimary: true,
      pointerType: "mouse",
    }),
  );
  window.dispatchEvent(
    new MouseEvent("mouseup", {
      bubbles: true,
      cancelable: true,
      button,
      detail,
    }),
  );
  return selection;
}

async function renderSized(element: ReactElement) {
  onTestFinished(() => {
    window.getSelection()?.removeAllRanges();
  });
  const container = document.createElement("div");
  container.style.cssText = "height: 900px; width: 820px; display: flex; flex-direction: column;";
  return await render(element, { container });
}

describe("Chat copy-on-select in MessagesTimeline", () => {
  it("copies user, assistant, and code selections while keeping manual copy", async () => {
    using writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const codeSample = "  const total = 1 + 2;\n  return total;";
    const entries = [
      makeMessage("User prompt first line.\n\nUser prompt second line.", "user", "user-1"),
      makeMessage(
        `Assistant intro with **token** word.\n\n\`\`\`ts\n${codeSample}\n\`\`\``,
        "assistant",
        "assistant-1",
      ),
    ];

    await using screen = await renderSized(
      <MessagesTimeline {...baseProps()} timelineEntries={entries} />,
    );

    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain("User prompt first line.");
      expect(
        screen.container.querySelectorAll(".chat-markdown-shiki code .line").length,
      ).toBeGreaterThanOrEqual(2);
    });

    const userFirst = findTextNode(screen.container, "User prompt first line.");
    const userSecond = findTextNode(screen.container, "User prompt second line.");
    const userSelection = simulateDragSelect({
      target: userFirst.parentElement!,
      startNode: userFirst,
      startOffset: 0,
      endNode: userSecond,
      endOffset: userSecond.data.length,
    });
    const expectedUserText = userSelection.toString();

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(expectedUserText);
    });
    expect(expectedUserText).toContain("\n");
    expect(window.getSelection()?.isCollapsed).toBe(false);
    expect(window.getSelection()?.toString()).toBe(expectedUserText);

    writeText.mockClear();
    const assistantText = findTextNode(screen.container, "Assistant intro");
    simulateDragSelect({
      target: assistantText.parentElement!,
      startNode: assistantText,
      startOffset: 0,
      endNode: assistantText,
      endOffset: "Assistant intro".length,
    });

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith("Assistant intro");
    });
    expect(window.getSelection()?.toString()).toBe("Assistant intro");

    const manualClipboard = new DataTransfer();
    assistantText.parentElement!.dispatchEvent(
      new ClipboardEvent("copy", {
        bubbles: true,
        cancelable: true,
        clipboardData: manualClipboard,
      }),
    );
    expect(manualClipboard.getData("text/plain")).toBe("Assistant intro");

    writeText.mockClear();
    const codeLines = screen.container.querySelectorAll(".chat-markdown-shiki code .line");
    const firstCodeLine = codeLines[0]!;
    const secondCodeLine = codeLines[1]!;
    const codeSelection = simulateDragSelect({
      target: firstCodeLine,
      startNode: firstCodeLine,
      startOffset: 0,
      endNode: secondCodeLine,
      endOffset: secondCodeLine.childNodes.length,
    });
    const expectedCodeText = codeSelection.toString();

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(expectedCodeText);
    });
    expect(expectedCodeText).toBe(codeSample);
    expect(window.getSelection()?.isCollapsed).toBe(false);
    expect(window.getSelection()?.toString()).toBe(codeSample);

    writeText.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Copy code" }));
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith(codeSample);
    });
  });

  it("supports double-click word selection without interfering with Cite toolbar", async () => {
    using writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const onCiteAssistantText = vi.fn(() => true);
    const entries = [
      makeMessage("Pick the **canary** word in this reply.", "assistant", "assistant-cite"),
    ];

    await using screen = await renderSized(
      <MessagesTimeline
        {...baseProps()}
        timelineEntries={entries}
        onCiteAssistantText={onCiteAssistantText}
      />,
    );

    const wordLocator = screen.getByText("canary");
    await expect.element(wordLocator).toBeVisible();
    await userEvent.dblClick(wordLocator);

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith("canary");
    });
    expect(window.getSelection()?.isCollapsed).toBe(false);
    expect(window.getSelection()?.toString()).toBe("canary");

    const citeButton = await vi.waitFor(() => {
      const button = document.querySelector<HTMLButtonElement>("[data-assistant-cite-action]");
      expect(button).not.toBeNull();
      return button!;
    });
    writeText.mockClear();
    await userEvent.click(citeButton);

    expect(onCiteAssistantText).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
  });

  it("ignores programmatic, stale, non-primary, editable, and outside selections", async () => {
    using writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
    const entries = [
      makeMessage("Assistant line inside timeline.", "assistant", "assistant-guard"),
    ];

    await using screen = await renderSized(
      <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
        <header data-testid="outside-header">Workspace header text</header>
        <div style={{ flex: 1, minHeight: 0 }}>
          <MessagesTimeline {...baseProps()} timelineEntries={entries} />
        </div>
        <textarea defaultValue="Composer draft text" aria-label="Composer draft" />
        <div contentEditable suppressContentEditableWarning data-testid="composer-editable">
          Editable composer body
        </div>
        <footer data-testid="outside-footer">Workspace footer text</footer>
      </div>,
    );

    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain("Assistant line inside timeline.");
    });

    const assistantText = findTextNode(screen.container, "Assistant line inside timeline.");
    const headerText = findTextNode(screen.container, "Workspace header text");
    const editableText = findTextNode(screen.container, "Editable composer body");
    const footerText = findTextNode(screen.container, "Workspace footer text");
    const textarea = screen.container.querySelector("textarea")!;

    setDomSelection(assistantText, 0, assistantText, 9);
    expect(writeText).not.toHaveBeenCalled();

    assistantText.parentElement!.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        button: 0,
        isPrimary: true,
        pointerType: "mouse",
      }),
    );
    window.dispatchEvent(
      new MouseEvent("mouseup", {
        bubbles: true,
        cancelable: true,
        button: 0,
        detail: 1,
      }),
    );
    expect(writeText).not.toHaveBeenCalled();

    window.getSelection()?.removeAllRanges();
    simulateDragSelect({
      target: assistantText.parentElement!,
      startNode: assistantText,
      startOffset: 0,
      endNode: assistantText,
      endOffset: 9,
      button: 2,
    });
    expect(writeText).not.toHaveBeenCalled();

    window.getSelection()?.removeAllRanges();
    simulateDragSelect({
      target: headerText.parentElement!,
      startNode: headerText,
      startOffset: 0,
      endNode: headerText,
      endOffset: 9,
    });
    expect(writeText).not.toHaveBeenCalled();

    textarea.focus();
    textarea.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        button: 0,
        isPrimary: true,
        pointerType: "mouse",
      }),
    );
    textarea.setSelectionRange(0, 8);
    window.dispatchEvent(
      new MouseEvent("mouseup", {
        bubbles: true,
        cancelable: true,
        button: 0,
        detail: 1,
      }),
    );
    expect(writeText).not.toHaveBeenCalled();

    window.getSelection()?.removeAllRanges();
    simulateDragSelect({
      target: editableText.parentElement!,
      startNode: editableText,
      startOffset: 0,
      endNode: editableText,
      endOffset: 8,
    });
    expect(writeText).not.toHaveBeenCalled();

    window.getSelection()?.removeAllRanges();
    simulateDragSelect({
      target: headerText.parentElement!,
      startNode: headerText,
      startOffset: 0,
      endNode: assistantText,
      endOffset: 9,
    });
    expect(writeText).not.toHaveBeenCalled();

    window.getSelection()?.removeAllRanges();
    simulateDragSelect({
      target: assistantText.parentElement!,
      startNode: assistantText,
      startOffset: 0,
      endNode: footerText,
      endOffset: 9,
    });
    expect(writeText).not.toHaveBeenCalled();
  });

  it("handles explicit and delayed clipboard rejection without execCommand fallback", async () => {
    let rejectWrite!: (error: unknown) => void;
    const pendingWrite = new Promise<void>((_resolve, reject) => {
      rejectWrite = reject;
    });
    using writeText = vi.spyOn(navigator.clipboard, "writeText").mockReturnValue(pendingWrite);
    using execCommand = vi.spyOn(document, "execCommand").mockReturnValue(true);
    const entries = [makeMessage("Resilient copy target.", "assistant", "assistant-fallback")];

    await using screen = await renderSized(
      <MessagesTimeline {...baseProps()} timelineEntries={entries} />,
    );

    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain("Resilient copy target.");
    });

    const assistantText = findTextNode(screen.container, "Resilient copy target.");
    simulateDragSelect({
      target: assistantText.parentElement!,
      startNode: assistantText,
      startOffset: 0,
      endNode: assistantText,
      endOffset: 9,
    });

    expect(writeText).toHaveBeenCalledWith("Resilient");
    rejectWrite(new DOMException("Clipboard denied", "NotAllowedError"));
    await Promise.allSettled([pendingWrite]);

    expect(execCommand).not.toHaveBeenCalled();
    expect(window.getSelection()?.isCollapsed).toBe(false);
    expect(window.getSelection()?.toString()).toBe("Resilient");
  });

  it("uses synchronous execCommand copy when navigator.clipboard is unavailable", async () => {
    const original = Object.getOwnPropertyDescriptor(Navigator.prototype, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const execCommand = vi.spyOn(document, "execCommand").mockReturnValue(true);
    onTestFinished(() => {
      execCommand.mockRestore();
      Reflect.deleteProperty(navigator, "clipboard");
      if (original) Object.defineProperty(Navigator.prototype, "clipboard", original);
    });

    const entries = [makeMessage("Fallback copy target.", "assistant", "assistant-no-clipboard")];

    await using screen = await renderSized(
      <MessagesTimeline {...baseProps()} timelineEntries={entries} />,
    );

    await vi.waitFor(() => {
      expect(screen.container.textContent).toContain("Fallback copy target.");
    });

    const assistantText = findTextNode(screen.container, "Fallback copy target.");
    simulateDragSelect({
      target: assistantText.parentElement!,
      startNode: assistantText,
      startOffset: 0,
      endNode: assistantText,
      endOffset: 8,
    });

    expect(execCommand).toHaveBeenCalledTimes(1);
    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(window.getSelection()?.isCollapsed).toBe(false);
    expect(window.getSelection()?.toString()).toBe("Fallback");
  });
});
