import { describe, expect, it, vi } from "vite-plus/test";

import {
  areSelectionSnapshotsEqual,
  observeChatCopyOnSelect,
  resolveChatCopyOnSelectText,
  snapshotSelection,
  writeChatSelectionToClipboard,
  type CopyOnSelectElementLike,
  type CopyOnSelectNodeLike,
  type CopyOnSelectSelectionLike,
} from "./chatCopyOnSelect";

class FakeNode implements CopyOnSelectElementLike {
  readonly tagName: string;
  readonly data: string;
  readonly attributes: Record<string, string>;
  readonly computedUserSelect: string;
  parentElement: FakeNode | null = null;
  readonly childNodes: FakeNode[] = [];
  readonly ownerDocument: {
    readonly defaultView: {
      readonly getComputedStyle: (element: CopyOnSelectElementLike) => {
        readonly userSelect: string;
      };
    };
  };

  constructor(
    tagName: string,
    data = "",
    attributes: Record<string, string> = {},
    computedUserSelect = "auto",
  ) {
    this.tagName = tagName;
    this.data = data;
    this.attributes = attributes;
    this.computedUserSelect = computedUserSelect;
    this.ownerDocument = {
      defaultView: {
        getComputedStyle: (element) => ({
          userSelect: element instanceof FakeNode ? element.computedUserSelect : "auto",
        }),
      },
    };
  }

  get nodeType(): number {
    return this.tagName === "#text" ? 3 : 1;
  }

  append(...children: FakeNode[]): this {
    for (const child of children) {
      child.parentElement = this;
      this.childNodes.push(child);
    }
    return this;
  }

  contains(node: CopyOnSelectNodeLike | null): boolean {
    if (node === null) return false;
    return node === this || this.childNodes.some((child) => child.contains(node));
  }

  matches(selector: string): boolean {
    return selector.split(", ").some((part) => {
      if (part.startsWith(".")) {
        return this.attributes.class?.split(" ").includes(part.slice(1)) ?? false;
      }
      if (!part.startsWith("[")) {
        return part.toLowerCase() === this.tagName.toLowerCase();
      }
      const inner = part.slice(1, -1);
      const separator = inner.indexOf("=");
      if (separator === -1) {
        return Object.hasOwn(this.attributes, inner);
      }
      const attr = inner.slice(0, separator);
      const expected = inner.slice(separator + 1).replace(/^"|"$/g, "");
      return Object.hasOwn(this.attributes, attr) && this.attributes[attr] === expected;
    });
  }

  closest(selector: string): CopyOnSelectElementLike | null {
    return this.matches(selector) ? this : (this.parentElement?.closest(selector) ?? null);
  }
}

function textNode(text: string): FakeNode {
  return new FakeNode("#text", text);
}

function fakeSelection({
  start,
  end,
  text,
  collapsed = false,
  anchor = start,
  focus = end,
}: {
  readonly start: readonly [FakeNode, number];
  readonly end: readonly [FakeNode, number];
  readonly text: string;
  readonly collapsed?: boolean;
  readonly anchor?: readonly [FakeNode, number];
  readonly focus?: readonly [FakeNode, number];
}): CopyOnSelectSelectionLike {
  const range = {
    collapsed,
    startContainer: start[0],
    startOffset: start[1],
    endContainer: end[0],
    endOffset: end[1],
  };
  return {
    isCollapsed: collapsed,
    rangeCount: 1,
    anchorNode: anchor[0],
    anchorOffset: anchor[1],
    focusNode: focus[0],
    focusOffset: focus[1],
    getRangeAt: () => range,
    toString: () => text,
  };
}

class FakeEventTarget {
  private readonly listeners = new Map<string, Set<(event: unknown) => void>>();

  addEventListener(type: string, listener: (event: unknown) => void): void {
    const existing = this.listeners.get(type);
    if (existing) existing.add(listener);
    else this.listeners.set(type, new Set([listener]));
  }

  removeEventListener(type: string, listener: (event: unknown) => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: unknown): void {
    const listeners = this.listeners.get(type);
    if (!listeners) return;
    for (const listener of Array.from(listeners)) {
      listener(event);
    }
  }
}

describe("resolveChatCopyOnSelectText", () => {
  it("returns exact selected text preserving leading spaces, indentation, and newlines", () => {
    const codeText = textNode("  const count = 1;\n\n  return count;\n");
    const container = new FakeNode("DIV").append(
      new FakeNode("PRE").append(new FakeNode("CODE").append(codeText)),
    );
    const selection = fakeSelection({
      start: [codeText, 0],
      end: [codeText, codeText.data.length],
      text: "  const count = 1;\n\n  return count;\n",
    });

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection,
        gesture: { detail: 1, initialSelection: null, selectionChanged: false },
      }),
    ).toBe("  const count = 1;\n\n  return count;\n");
  });

  it("preserves whitespace-only non-empty selections without trimming", () => {
    const codeText = textNode("    ");
    const container = new FakeNode("DIV").append(new FakeNode("CODE").append(codeText));
    const selection = fakeSelection({
      start: [codeText, 0],
      end: [codeText, 4],
      text: "    ",
    });

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection,
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBe("    ");
  });

  it("rejects collapsed, empty, null-gesture, and unchanged stale single-click selections", () => {
    const text = textNode("Assistant reply");
    const container = new FakeNode("DIV").append(new FakeNode("P").append(text));
    const selection = fakeSelection({
      start: [text, 0],
      end: [text, 9],
      text: "Assistant",
    });
    const staleSnapshot = snapshotSelection(selection);

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection,
        gesture: null,
      }),
    ).toBeNull();

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({ start: [text, 2], end: [text, 2], text: "", collapsed: true }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({ start: [text, 0], end: [text, 4], text: "" }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection,
        gesture: { detail: 1, initialSelection: staleSnapshot, selectionChanged: false },
      }),
    ).toBeNull();

    expect(areSelectionSnapshotsEqual(staleSnapshot, snapshotSelection(selection))).toBe(true);
  });

  it("allows double- and triple-click selections with a zero-offset trailing boundary", () => {
    const paragraphText = textNode("Hello world");
    const heading = new FakeNode("H3", "", { class: "sr-only select-none" });
    const container = new FakeNode("DIV").append(new FakeNode("P").append(paragraphText), heading);
    const wordSelection = fakeSelection({
      start: [paragraphText, 0],
      end: [paragraphText, 5],
      text: "Hello",
    });
    const tripleClickSelection = fakeSelection({
      start: [paragraphText, 0],
      end: [heading, 0],
      text: "Hello world\n",
    });

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: wordSelection,
        gesture: {
          detail: 2,
          initialSelection: snapshotSelection(wordSelection),
          selectionChanged: false,
        },
      }),
    ).toBe("Hello");

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: tripleClickSelection,
        gesture: { detail: 3, initialSelection: null, selectionChanged: true },
      }),
    ).toBe("Hello world\n");
  });

  it("rejects selections outside the timeline container or crossing its boundary", () => {
    const insideText = textNode("Inside message");
    const outsideText = textNode("Sidebar item");
    const timeline = new FakeNode("DIV").append(new FakeNode("P").append(insideText));
    const sidebar = new FakeNode("ASIDE").append(new FakeNode("P").append(outsideText));
    const root = new FakeNode("MAIN").append(timeline, sidebar);
    expect(root.contains(outsideText)).toBe(true);

    expect(
      resolveChatCopyOnSelectText({
        container: timeline,
        selection: fakeSelection({
          start: [outsideText, 0],
          end: [outsideText, 7],
          text: "Sidebar",
        }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();

    expect(
      resolveChatCopyOnSelectText({
        container: timeline,
        selection: fakeSelection({
          start: [insideText, 0],
          end: [outsideText, 7],
          text: "Inside messageSidebar",
        }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();
  });

  it.each([
    ["textarea", new FakeNode("TEXTAREA")],
    ["input", new FakeNode("INPUT")],
    ["select", new FakeNode("SELECT")],
    ["contenteditable=true", new FakeNode("DIV", "", { contenteditable: "true" })],
    ["contenteditable empty", new FakeNode("DIV", "", { contenteditable: "" })],
    [
      "contenteditable=plaintext-only",
      new FakeNode("DIV", "", { contenteditable: "plaintext-only" }),
    ],
    ["role=textbox", new FakeNode("DIV", "", { role: "textbox" })],
    ["button", new FakeNode("BUTTON")],
    ["role=button", new FakeNode("SPAN", "", { role: "button" })],
    ["role=toolbar", new FakeNode("DIV", "", { role: "toolbar" })],
    ["select-none", new FakeNode("DIV", "", { class: "select-none" })],
    ["computed user-select: none", new FakeNode("DIV", "", {}, "none")],
    ["hidden", new FakeNode("DIV", "", { hidden: "" })],
    ["aria-hidden", new FakeNode("DIV", "", { "aria-hidden": "true" })],
  ])("rejects selections inside %s", (_label, excluded) => {
    const innerText = textNode("Should not copy");
    excluded.append(innerText);
    const container = new FakeNode("DIV").append(excluded);

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({
          start: [innerText, 0],
          end: [innerText, 6],
          text: "Should",
        }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();
  });

  it("rejects selections ending inside a button or an editable element even at offset zero", () => {
    const messageText = textNode("Hello");
    const buttonText = textNode("Cite");
    const button = new FakeNode("BUTTON").append(buttonText);
    const textarea = new FakeNode("TEXTAREA");
    const container = new FakeNode("DIV").append(
      new FakeNode("P").append(messageText),
      button,
      textarea,
    );

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({
          start: [messageText, 0],
          end: [buttonText, 2],
          text: "HelloCi",
        }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({
          start: [messageText, 0],
          end: [textarea, 0],
          text: "Hello",
        }),
        gesture: { detail: 3, initialSelection: null, selectionChanged: true },
      }),
    ).toBeNull();
  });

  it("allows selections inside non-editable contenteditable=false text", () => {
    const labelText = textNode("Quoted text");
    const container = new FakeNode("DIV").append(
      new FakeNode("SPAN", "", { contenteditable: "false" }).append(labelText),
    );

    expect(
      resolveChatCopyOnSelectText({
        container,
        selection: fakeSelection({
          start: [labelText, 0],
          end: [labelText, 6],
          text: "Quoted",
        }),
        gesture: { detail: 1, initialSelection: null, selectionChanged: true },
      }),
    ).toBe("Quoted");
  });
});

describe("observeChatCopyOnSelect", () => {
  function setupObserverHarness() {
    const text = textNode("Select me");
    const paragraph = new FakeNode("P").append(text);
    const button = new FakeNode("BUTTON").append(textNode("Cite"));
    const outside = new FakeNode("DIV").append(textNode("Outside"));

    const docEvents = new FakeEventTarget();
    const viewEvents = new FakeEventTarget();
    const containerEvents = new FakeEventTarget();

    let currentSelection: CopyOnSelectSelectionLike | null = null;
    const writeText = vi.fn().mockResolvedValue(undefined);
    const copied: string[] = [];

    const view = Object.assign(viewEvents, {
      getSelection: () => currentSelection,
      navigator: { clipboard: { writeText } },
    });
    const doc = Object.assign(docEvents, {
      defaultView: view,
    });
    const container = Object.assign(new FakeNode("DIV").append(paragraph, button), {
      ownerDocument: doc,
      addEventListener: containerEvents.addEventListener.bind(containerEvents),
      removeEventListener: containerEvents.removeEventListener.bind(containerEvents),
      dispatch: containerEvents.dispatch.bind(containerEvents),
    });

    const dispose = observeChatCopyOnSelect({
      container: container as unknown as HTMLElement,
      writeClipboard: (value) => {
        copied.push(value);
        return true;
      },
    });

    return {
      text,
      paragraph,
      button,
      outside,
      docEvents,
      viewEvents,
      container,
      copied,
      setSelection: (next: CopyOnSelectSelectionLike | null) => {
        currentSelection = next;
      },
      dispose,
    };
  }

  it("copies once on a primary drag and ignores programmatic or non-primary gestures", () => {
    const harness = setupObserverHarness();
    const selected = fakeSelection({
      start: [harness.text, 0],
      end: [harness.text, 9],
      text: "Select me",
    });

    harness.setSelection(selected);
    harness.docEvents.dispatch("selectionchange", {});
    expect(harness.copied).toEqual([]);

    harness.docEvents.dispatch("pointerdown", {
      isPrimary: true,
      button: 2,
      pointerType: "mouse",
      target: harness.paragraph,
    });
    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 2,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.viewEvents.dispatch("mouseup", { button: 2, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.setSelection(null);
    harness.docEvents.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      target: harness.paragraph,
    });
    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.setSelection(selected);
    harness.docEvents.dispatch("selectionchange", {});
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual(["Select me"]);

    harness.docEvents.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      target: harness.paragraph,
    });
    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual(["Select me"]);

    harness.dispose();
  });

  it("cancels gestures on buttons, touch pointers, pointercancel, and contextmenu", () => {
    const harness = setupObserverHarness();
    const selected = fakeSelection({
      start: [harness.text, 0],
      end: [harness.text, 6],
      text: "Select",
    });

    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.button,
    });
    harness.setSelection(selected);
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.setSelection(null);
    harness.docEvents.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "touch",
      target: harness.paragraph,
    });
    harness.container.dispatch("mousedown", {
      button: 0,
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.setSelection(selected);
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.setSelection(null);
    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.setSelection(selected);
    harness.viewEvents.dispatch("pointercancel", {});
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.setSelection(null);
    harness.container.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      defaultPrevented: false,
      target: harness.paragraph,
    });
    harness.setSelection(selected);
    harness.docEvents.dispatch("contextmenu", {});
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.setSelection(null);
    harness.docEvents.dispatch("pointerdown", {
      isPrimary: true,
      button: 0,
      pointerType: "mouse",
      target: harness.outside,
    });
    harness.setSelection(selected);
    harness.viewEvents.dispatch("mouseup", { button: 0, detail: 1 });
    expect(harness.copied).toEqual([]);

    harness.dispose();
  });
});

describe("writeChatSelectionToClipboard", () => {
  it("writes via navigator.clipboard.writeText without touching execCommand", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const execCommand = vi.fn().mockReturnValue(true);

    await expect(
      writeChatSelectionToClipboard("  exact\nline  ", {
        clipboard: { writeText },
        document: {
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          execCommand,
        },
      }),
    ).resolves.toBe(true);

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith("  exact\nline  ");
    expect(execCommand).not.toHaveBeenCalled();
  });

  it("uses synchronous execCommand only when async clipboard is missing", async () => {
    const events = new FakeEventTarget();
    let writtenPlainText: string | null = null;
    let prevented = false;
    let stopped = false;

    const fakeDoc = {
      addEventListener: events.addEventListener.bind(events),
      removeEventListener: events.removeEventListener.bind(events),
      execCommand: vi.fn((command: string) => {
        if (command !== "copy") return false;
        events.dispatch("copy", {
          clipboardData: {
            setData: (type: string, data: string) => {
              if (type === "text/plain") writtenPlainText = data;
            },
          },
          preventDefault: () => {
            prevented = true;
          },
          stopImmediatePropagation: () => {
            stopped = true;
          },
        });
        return true;
      }),
    };

    const resultPromise = writeChatSelectionToClipboard("fallback text\n", {
      clipboard: undefined,
      document: fakeDoc,
    });
    expect(fakeDoc.execCommand).toHaveBeenCalledTimes(1);
    expect(fakeDoc.execCommand).toHaveBeenCalledWith("copy");
    expect(writtenPlainText).toBe("fallback text\n");
    expect(prevented).toBe(true);
    expect(stopped).toBe(true);
    await expect(resultPromise).resolves.toBe(true);
  });

  it("does not fall back to execCommand on explicit or delayed writeText rejection", async () => {
    const execCommand = vi.fn().mockReturnValue(true);
    const doc = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      execCommand,
    };

    const immediateReject = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    await expect(
      writeChatSelectionToClipboard("denied copy", {
        clipboard: { writeText: immediateReject },
        document: doc,
      }),
    ).resolves.toBe(false);
    expect(immediateReject).toHaveBeenCalledWith("denied copy");
    expect(execCommand).not.toHaveBeenCalled();

    let rejectLater!: (error: unknown) => void;
    const delayedWriteText = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectLater = reject;
        }),
    );
    const delayedResult = writeChatSelectionToClipboard("delayed denial", {
      clipboard: { writeText: delayedWriteText },
      document: doc,
    });
    rejectLater(new Error("Delayed NotAllowedError"));
    await expect(delayedResult).resolves.toBe(false);
    expect(delayedWriteText).toHaveBeenCalledWith("delayed denial");
    expect(execCommand).not.toHaveBeenCalled();
  });

  it("fails silently with false when execCommand throws or text is empty", async () => {
    const execCommand = vi.fn(() => {
      throw new Error("Blocked");
    });

    await expect(
      writeChatSelectionToClipboard("silent failure", {
        clipboard: undefined,
        document: {
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          execCommand,
        },
      }),
    ).resolves.toBe(false);
    expect(execCommand).toHaveBeenCalledWith("copy");

    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(
      writeChatSelectionToClipboard("", {
        clipboard: { writeText },
      }),
    ).resolves.toBe(false);
    expect(writeText).not.toHaveBeenCalled();
  });
});
