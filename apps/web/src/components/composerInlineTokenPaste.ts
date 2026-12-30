import { ComposerContextId } from "@t3tools/contracts";
import type {
  ComposerContextClipboardFragment,
  ComposerContextRecord,
  ScopedThreadRef,
  ThreadContextRecord,
} from "@t3tools/contracts";
import {
  COMPOSER_CONTEXT_CLIPBOARD_MIME,
  decodeComposerContextFragment,
  decodeComposerContextClipboardHtml,
} from "@t3tools/shared/composerContextClipboard";
import {
  collectComposerContextReferences,
  formatComposerContextReference,
  replaceComposerContextReferences,
  threadContextRecord,
  threadLinkContextReferences,
} from "@t3tools/shared/composerContextReferences";
import { DEFAULT_HOSTED_APP_URL } from "@t3tools/shared/connectAuth";
import { restorePastedMarkdownLinks } from "@t3tools/shared/markdownClipboard";
import { hostedThreadLink, parseThreadLinkHref } from "@t3tools/shared/threadLinks";
import { copiedThreadLinkOrigin } from "~/hostedPairing";
import { readThreadShell } from "~/state/entities";

const threadTitle = (ref: ScopedThreadRef) => readThreadShell(ref)?.title;

// Matches ProseMirror's default clipboard parser, which a custom handlePaste bypasses. A leading
// BOM is not content, and kept it would stop a first-line fence from opening a code block.
export function readPastedPlainText(clipboardData: Pick<DataTransfer, "getData">): string {
  return clipboardData
    .getData("text/plain")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n");
}

export interface PastedComposerClipboard {
  readonly text: string;
  readonly context: ComposerContextClipboardFragment | null;
  readonly thread?: ThreadContextRecord;
}

// The shared Markdown scanner already handles public links. Other origins must match Copy link exactly.
function pastedWorkspaceThread(href: string, copied: ComposerContextClipboardFragment | null) {
  if (!href.startsWith("http")) return null;
  const origin = copiedThreadLinkOrigin();
  if (origin === DEFAULT_HOSTED_APP_URL || !href.startsWith(`${origin}/threads/`)) return null;
  const link = parseThreadLinkHref(href, [origin]);
  // The thread shell key uses the first NUL to separate the environment and thread IDs.
  if (!link?.environmentId || link.environmentId.includes("\u0000")) return null;
  const ref = { environmentId: link.environmentId, threadId: link.threadId };
  if (hostedThreadLink(ref, origin) !== href) return null;

  if (!copied) return threadContextRecord(ref, threadTitle(ref) ?? "Thread");
  const record = copied.records.length === 1 ? copied.records[0] : undefined;
  return record?.kind === "thread" &&
    "threadId" in record &&
    record.environmentId === ref.environmentId &&
    record.threadId === ref.threadId
    ? record
    : null;
}

export function readPastedComposerClipboard(
  clipboardData: Pick<DataTransfer, "getData">,
  plainTextOnly = false,
): PastedComposerClipboard {
  const plain = readPastedPlainText(clipboardData);
  if (plainTextOnly || !plain) return { text: plain, context: null };
  const html = clipboardData.getData("text/html");
  const copied =
    decodeComposerContextFragment(clipboardData.getData(COMPOSER_CONTEXT_CLIPBOARD_MIME)) ??
    decodeComposerContextClipboardHtml(html);
  const candidate = plain.trimEnd();
  const thread = pastedWorkspaceThread(candidate, copied);
  const text = restorePastedMarkdownLinks(plain, html, thread ? candidate : undefined);
  if (thread && text === plain) {
    return {
      text,
      thread,
      context: { version: 1, source: { environmentId: thread.environmentId }, records: [thread] },
    };
  }
  const threads = threadLinkContextReferences(text, copied?.records ?? [], threadTitle);
  const source =
    copied?.source ??
    (threads.records[0] ? { environmentId: threads.records[0].environmentId } : null);
  if (source === null) return { text, context: null };
  const pastedIds = new Set<string>(
    collectComposerContextReferences(threads.text).map((occurrence) => occurrence.contextId),
  );
  const records = new Map<string, ComposerContextRecord>();
  for (const record of [...(copied?.records ?? []), ...threads.records]) {
    if (
      record.kind === "preview-annotation" &&
      !("payload" in record) &&
      pastedIds.has(record.contextId) &&
      record.screenshotContextId
    ) {
      pastedIds.add(record.screenshotContextId);
    }
    records.set(record.contextId, record);
  }
  const context: ComposerContextClipboardFragment = {
    version: 1,
    source,
    records: [...records.values()].filter((record) => pastedIds.has(record.contextId)),
  };
  return { text, context };
}

export function importPastedComposerText(
  { text: pastedText, context: fragment, thread }: PastedComposerClipboard,
  importContextFragment?: (
    fragment: ComposerContextClipboardFragment,
  ) => ReadonlyMap<string, string>,
): string {
  const rewrittenIds =
    fragment && fragment.records.length > 0 ? importContextFragment?.(fragment) : null;
  if (!rewrittenIds || rewrittenIds.size === 0) return pastedText;
  const nextId = (contextId: string) => {
    const id = rewrittenIds.get(contextId);
    return id ? ComposerContextId.make(id) : undefined;
  };
  if (thread) {
    const contextId = nextId(thread.contextId);
    if (!contextId) return pastedText;
    const trailing = pastedText.slice(pastedText.trimEnd().length);
    return formatComposerContextReference({ ...thread, contextId }) + trailing;
  }
  const text = replaceComposerContextReferences(pastedText, (occurrence) => {
    const contextId = nextId(occurrence.contextId);
    return contextId
      ? formatComposerContextReference({
          ...occurrence,
          contextId,
          kind: occurrence.kind === "element" ? "preview-annotation" : occurrence.kind,
        })
      : occurrence.source;
  });
  // A thread the import refused, on a machine this agent cannot read, stays the link it was.
  return threadLinkContextReferences(text, fragment?.records ?? [], threadTitle, (record) =>
    nextId(record.contextId),
  ).text;
}
