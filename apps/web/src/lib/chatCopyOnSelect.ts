const EDITABLE_SELECTOR = [
  "input",
  "textarea",
  "select",
  '[contenteditable=""]',
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[role="textbox"]',
].join(", ");

const HARD_EXCLUDED_SELECTOR = [
  "button",
  '[role="button"]',
  '[role="toolbar"]',
  ".sr-only",
  "[hidden]",
  '[aria-hidden="true"]',
].join(", ");

export interface CopyOnSelectNodeLike {
  readonly nodeType: number;
  readonly parentElement: CopyOnSelectElementLike | null;
}

export interface CopyOnSelectElementLike extends CopyOnSelectNodeLike {
  readonly ownerDocument?: {
    readonly defaultView?: {
      getComputedStyle?(element: CopyOnSelectElementLike): {
        readonly userSelect?: string;
      };
    } | null;
  } | null;
  contains(node: CopyOnSelectNodeLike | null): boolean;
  closest(selector: string): CopyOnSelectElementLike | null;
}

export interface CopyOnSelectRangeLike {
  readonly collapsed: boolean;
  readonly startContainer: CopyOnSelectNodeLike;
  readonly startOffset: number;
  readonly endContainer: CopyOnSelectNodeLike;
  readonly endOffset: number;
}

export interface CopyOnSelectSelectionLike {
  readonly isCollapsed: boolean;
  readonly rangeCount: number;
  readonly anchorNode: CopyOnSelectNodeLike | null;
  readonly anchorOffset: number;
  readonly focusNode: CopyOnSelectNodeLike | null;
  readonly focusOffset: number;
  getRangeAt(index: number): CopyOnSelectRangeLike;
  toString(): string;
}

export interface SelectionSnapshot {
  readonly collapsed: boolean;
  readonly anchorNode: CopyOnSelectNodeLike | null;
  readonly anchorOffset: number;
  readonly focusNode: CopyOnSelectNodeLike | null;
  readonly focusOffset: number;
  readonly startContainer: CopyOnSelectNodeLike;
  readonly startOffset: number;
  readonly endContainer: CopyOnSelectNodeLike;
  readonly endOffset: number;
  readonly text: string;
}

export interface PointerSelectionGesture {
  readonly detail: number;
  readonly initialSelection: SelectionSnapshot | null;
  readonly selectionChanged: boolean;
}

export interface ClipboardWriterTarget {
  readonly clipboard?: Pick<Clipboard, "writeText"> | undefined;
  readonly document?:
    | Pick<Document, "addEventListener" | "removeEventListener" | "execCommand">
    | undefined;
}

function elementOf(node: CopyOnSelectNodeLike | null): CopyOnSelectElementLike | null {
  if (node === null) return null;
  return node.nodeType === 1 ? (node as CopyOnSelectElementLike) : node.parentElement;
}

export function isEditableCopyOnSelectNode(node: CopyOnSelectNodeLike | null): boolean {
  const element = elementOf(node);
  return element !== null && element.closest(EDITABLE_SELECTOR) !== null;
}

export function isExcludedCopyOnSelectNode(node: CopyOnSelectNodeLike | null): boolean {
  const element = elementOf(node);
  if (element === null) return false;
  if (element.closest(HARD_EXCLUDED_SELECTOR) !== null) return true;
  const userSelect = element.ownerDocument?.defaultView?.getComputedStyle?.(element).userSelect;
  if (userSelect === "none") return true;
  if (userSelect === "text") return false;
  return element.closest(".select-none") !== null;
}

export function snapshotSelection(
  selection: CopyOnSelectSelectionLike | null,
): SelectionSnapshot | null {
  if (selection === null || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  return {
    collapsed: selection.isCollapsed || range.collapsed,
    anchorNode: selection.anchorNode,
    anchorOffset: selection.anchorOffset,
    focusNode: selection.focusNode,
    focusOffset: selection.focusOffset,
    startContainer: range.startContainer,
    startOffset: range.startOffset,
    endContainer: range.endContainer,
    endOffset: range.endOffset,
    text: selection.toString(),
  };
}

export function areSelectionSnapshotsEqual(
  left: SelectionSnapshot | null,
  right: SelectionSnapshot | null,
): boolean {
  if (left === right) return true;
  if (left === null || right === null) return false;
  return (
    left.collapsed === right.collapsed &&
    left.anchorNode === right.anchorNode &&
    left.anchorOffset === right.anchorOffset &&
    left.focusNode === right.focusNode &&
    left.focusOffset === right.focusOffset &&
    left.startContainer === right.startContainer &&
    left.startOffset === right.startOffset &&
    left.endContainer === right.endContainer &&
    left.endOffset === right.endOffset &&
    left.text === right.text
  );
}

function isEligibleEndpoint(
  container: CopyOnSelectElementLike,
  node: CopyOnSelectNodeLike | null,
  allowZeroOffsetExcludedBoundary: boolean,
): boolean {
  if (node === null || !container.contains(node)) return false;
  if (isEditableCopyOnSelectNode(node)) return false;
  if (allowZeroOffsetExcludedBoundary) return true;
  return !isExcludedCopyOnSelectNode(node);
}

/**
 * Returns the exact plain text to copy after a completed primary-button pointer gesture, or null
 * when the selection is empty, stale, outside `container`, or touches an excluded control.
 */
export function resolveChatCopyOnSelectText({
  container,
  selection,
  gesture,
}: {
  readonly container: CopyOnSelectElementLike;
  readonly selection: CopyOnSelectSelectionLike | null;
  readonly gesture: PointerSelectionGesture | null;
}): string | null {
  if (
    gesture === null ||
    selection === null ||
    selection.isCollapsed ||
    selection.rangeCount === 0
  ) {
    return null;
  }

  const text = selection.toString();
  if (text.length === 0) return null;

  const current = snapshotSelection(selection);
  if (current === null || current.collapsed) return null;

  if (
    gesture.detail < 2 &&
    !gesture.selectionChanged &&
    areSelectionSnapshotsEqual(gesture.initialSelection, current)
  ) {
    return null;
  }

  const lastRange = selection.getRangeAt(selection.rangeCount - 1);
  // Triple-click line selections can land at offset 0 of the next block (for example a hidden
  // heading or action bar) without including any characters from that node.
  const emptyTrailingBoundary =
    lastRange.endOffset === 0 && lastRange.endContainer !== lastRange.startContainer;
  const focusIsEmptyTrailingBoundary =
    emptyTrailingBoundary &&
    selection.focusOffset === 0 &&
    selection.focusNode === lastRange.endContainer &&
    selection.focusNode !== selection.anchorNode;

  if (
    !isEligibleEndpoint(container, selection.anchorNode, false) ||
    !isEligibleEndpoint(container, selection.focusNode, focusIsEmptyTrailingBoundary)
  ) {
    return null;
  }

  let hasNonCollapsedRange = false;
  for (let index = 0; index < selection.rangeCount; index += 1) {
    const range = selection.getRangeAt(index);
    if (range.collapsed) continue;
    hasNonCollapsedRange = true;
    const rangeEmptyTrailingBoundary =
      range.endOffset === 0 && range.endContainer !== range.startContainer;
    if (
      !isEligibleEndpoint(container, range.startContainer, false) ||
      !isEligibleEndpoint(container, range.endContainer, rangeEmptyTrailingBoundary)
    ) {
      return null;
    }
  }

  return hasNonCollapsedRange ? text : null;
}

function copyActiveSelectionWithExecCommand(
  doc: Pick<Document, "addEventListener" | "removeEventListener" | "execCommand"> | undefined,
  text: string,
): boolean {
  if (!doc || typeof doc.execCommand !== "function") return false;
  // Intercept the synchronous copy event so markdown copy handlers do not rewrite plain text
  // and the active DOM selection stays highlighted.
  const onCopy = (event: Event) => {
    const clipboardData = (event as ClipboardEvent).clipboardData;
    if (!clipboardData) return;
    clipboardData.setData("text/plain", text);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  doc.addEventListener("copy", onCopy, { capture: true });
  try {
    return doc.execCommand("copy");
  } catch {
    return false;
  } finally {
    doc.removeEventListener("copy", onCopy, { capture: true });
  }
}

export async function writeChatSelectionToClipboard(
  text: string,
  target: ClipboardWriterTarget,
): Promise<boolean> {
  if (text.length === 0) return false;
  const writeText = target.clipboard?.writeText;
  if (typeof writeText === "function") {
    try {
      await writeText.call(target.clipboard, text);
      return true;
    } catch {
      return false;
    }
  }
  return copyActiveSelectionWithExecCommand(target.document, text);
}

interface ActiveGestureState {
  readonly initialSelection: SelectionSnapshot | null;
  selectionChanged: boolean;
}

export function observeChatCopyOnSelect({
  container,
  writeClipboard = writeChatSelectionToClipboard,
}: {
  readonly container: HTMLElement;
  readonly writeClipboard?: (
    text: string,
    target: ClipboardWriterTarget,
  ) => Promise<boolean> | boolean;
}): () => void {
  const doc = container.ownerDocument;
  const view = doc.defaultView;
  if (!view) return () => {};

  let gesture: ActiveGestureState | null = null;
  let ignoreTouchCompatMouse = false;

  const cancelGesture = () => {
    gesture = null;
  };

  const isEligibleStartTarget = (target: EventTarget | null): boolean => {
    if (target === null || !("nodeType" in target)) return false;
    const node = target as Node;
    return (
      container.contains(node) &&
      !isEditableCopyOnSelectNode(node) &&
      !isExcludedCopyOnSelectNode(node)
    );
  };

  const onDocumentPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    ignoreTouchCompatMouse = event.pointerType === "touch";
    cancelGesture();
  };

  const onContainerPointerDown = (event: PointerEvent) => {
    if (
      !event.isPrimary ||
      event.button !== 0 ||
      event.pointerType === "touch" ||
      event.defaultPrevented ||
      !isEligibleStartTarget(event.target)
    ) {
      cancelGesture();
      return;
    }
    gesture = {
      initialSelection: snapshotSelection(view.getSelection()),
      selectionChanged: false,
    };
  };

  const onContainerMouseDown = (event: MouseEvent) => {
    if (ignoreTouchCompatMouse) {
      ignoreTouchCompatMouse = false;
      return;
    }
    if (event.button !== 0 || event.defaultPrevented) {
      cancelGesture();
      return;
    }
    if (gesture !== null) return;
    if (!isEligibleStartTarget(event.target)) return;
    gesture = {
      initialSelection: snapshotSelection(view.getSelection()),
      selectionChanged: false,
    };
  };

  const onSelectionChange = () => {
    if (gesture !== null) {
      gesture.selectionChanged = true;
    }
  };

  const onMouseUp = (event: MouseEvent) => {
    if (event.button !== 0) return;
    const activeGesture = gesture;
    gesture = null;
    if (activeGesture === null) return;

    const text = resolveChatCopyOnSelectText({
      container,
      selection: view.getSelection(),
      gesture: {
        detail: event.detail,
        initialSelection: activeGesture.initialSelection,
        selectionChanged: activeGesture.selectionChanged,
      },
    });
    if (text === null) return;

    void Promise.resolve(
      writeClipboard(text, {
        clipboard: view.navigator?.clipboard,
        document: doc,
      }),
    ).catch(() => false);
  };

  doc.addEventListener("pointerdown", onDocumentPointerDown, true);
  container.addEventListener("pointerdown", onContainerPointerDown);
  container.addEventListener("mousedown", onContainerMouseDown);
  doc.addEventListener("selectionchange", onSelectionChange);
  view.addEventListener("mouseup", onMouseUp);
  view.addEventListener("pointercancel", cancelGesture);
  doc.addEventListener("dragstart", cancelGesture, true);
  doc.addEventListener("contextmenu", cancelGesture, true);
  view.addEventListener("blur", cancelGesture);

  return () => {
    cancelGesture();
    doc.removeEventListener("pointerdown", onDocumentPointerDown, true);
    container.removeEventListener("pointerdown", onContainerPointerDown);
    container.removeEventListener("mousedown", onContainerMouseDown);
    doc.removeEventListener("selectionchange", onSelectionChange);
    view.removeEventListener("mouseup", onMouseUp);
    view.removeEventListener("pointercancel", cancelGesture);
    doc.removeEventListener("dragstart", cancelGesture, true);
    doc.removeEventListener("contextmenu", cancelGesture, true);
    view.removeEventListener("blur", cancelGesture);
  };
}
