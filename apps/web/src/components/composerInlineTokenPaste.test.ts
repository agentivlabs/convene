import { threadChipCopyTarget } from "@t3tools/client-runtime/thread-reference";
import { type ComposerContextClipboardFragment, EnvironmentId, ThreadId } from "@t3tools/contracts";
import {
  COMPOSER_CONTEXT_CLIPBOARD_MIME,
  encodeComposerContextClipboardHtml,
  encodeComposerContextFragment,
} from "@t3tools/shared/composerContextClipboard";
import { threadContextRecord } from "@t3tools/shared/composerContextReferences";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { importPastedComposerText, readPastedComposerClipboard } from "./composerInlineTokenPaste";

const thread = {
  environmentId: EnvironmentId.make("env-1"),
  threadId: ThreadId.make("thread-1"),
};
const clipboard = (data: Record<string, string>) =>
  readPastedComposerClipboard({ getData: (type) => data[type] ?? "" });
const chip = (title: string) =>
  `[${title}](t3-context://v1/thread/${threadContextRecord(thread, title).contextId})`;

/** Imports every record it is offered, as the composer does for a thread its agent can read. */
const importAll =
  (imported: Array<ComposerContextClipboardFragment>) =>
  (fragment: ComposerContextClipboardFragment) => {
    imported.push(fragment);
    return new Map(fragment.records.map((record) => [record.contextId, record.contextId]));
  };

describe("importPastedComposerText", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("restores an exact self-hosted link after a plain-text copy unless the destination declines it", () => {
    const location = new URL("https://convene.test:8443/");
    vi.stubGlobal("window", { location });
    const ref = { environmentId: EnvironmentId.make("env/1%00"), threadId: ThreadId.make("t%2F?") };
    const url = threadChipCopyTarget(ref, "Title", location.origin).value;
    const paste = clipboard({ "text/plain": url });
    const imported: Array<ComposerContextClipboardFragment> = [];
    const record = threadContextRecord(ref, "Thread");
    expect(importPastedComposerText(paste, importAll(imported))).toBe(
      `[Thread](t3-context://v1/thread/${record.contextId})`,
    );
    expect(imported[0]?.records).toEqual([record]);
    expect(importPastedComposerText(paste, () => new Map())).toBe(url);
    expect(readPastedComposerClipboard({ getData: () => url }, true)).toEqual({
      text: url,
      context: null,
    });
    for (const text of [
      url.replace("/threads/", "/threads/%00"),
      url.replace("env%2F", "env%00%2F"),
      url.replace(":8443", ":4443"),
      url.replace("convene.test", "user@convene.test"),
      url.replace("/threads/", "/"),
      url + "/extra",
      url + "?prompt=hello",
      url + "#token",
    ]) {
      expect(clipboard({ "text/plain": text })).toEqual({ text, context: null });
    }
  });

  it("restores a self-hosted thread chip only when the link matches its clipboard record", () => {
    const location = new URL("https://convene.test:8443/");
    vi.stubGlobal("window", { location });
    const target = threadChipCopyTarget(thread, "Fix the login flow", location.origin);
    const fragment = encodeComposerContextFragment(target.fragment!)!;
    for (const [type, data] of [
      [COMPOSER_CONTEXT_CLIPBOARD_MIME, fragment],
      ["text/html", encodeComposerContextClipboardHtml(target.value, fragment)],
    ] as const) {
      const paste = clipboard({ "text/plain": target.value, [type]: data });
      const imported: Array<ComposerContextClipboardFragment> = [];
      expect(importPastedComposerText(paste, importAll(imported))).toBe(chip("Fix the login flow"));
      expect(imported).toEqual([target.fragment]);
      expect(importPastedComposerText(paste, () => new Map())).toBe(target.value);
    }

    for (const text of [
      target.value + "-other",
      target.value.replace("convene.test", "other.test"),
    ]) {
      const mismatch = clipboard({
        "text/plain": text,
        [COMPOSER_CONTEXT_CLIPBOARD_MIME]: fragment,
      });
      expect(importPastedComposerText(mismatch, importAll([]))).toBe(text);
    }
    const malformed = clipboard({
      "text/plain": target.value,
      [COMPOSER_CONTEXT_CLIPBOARD_MIME]: fragment.replace(
        '"threadId":"thread-1"',
        '"threadId":"\\ud800"',
      ),
    });
    expect(importPastedComposerText(malformed, importAll([]))).toBe(target.value);
  });

  it("pastes a copied thread link back as the chip it was copied from", () => {
    const target = threadChipCopyTarget(thread, "Fix the login flow");
    const imported: Array<ComposerContextClipboardFragment> = [];
    const text = importPastedComposerText(
      clipboard({
        "text/plain": `See ${target.value}`,
        [COMPOSER_CONTEXT_CLIPBOARD_MIME]: encodeComposerContextFragment(target.fragment!)!,
      }),
      importAll(imported),
    );
    expect(text).toBe(`See ${chip("Fix the login flow")}`);
    expect(imported.map((fragment) => fragment.records)).toEqual([target.fragment!.records]);
  });

  it("makes a chip of a v2 link pasted without T3's clipboard format", () => {
    const text = importPastedComposerText(
      clipboard({ "text/plain": "[Login](t3-thread://v2/env-1/thread-1)" }),
      importAll([]),
    );
    expect(text).toBe(chip("Login"));
    const withBrackets = clipboard({
      "text/plain": String.raw`[Fix \[login\]](https://app.t3.codes/threads/env-1/thread-1)`,
    });
    expect(importPastedComposerText(withBrackets, importAll([]))).toBe(chip("Fix login"));
  });

  it("imports CRLF and CR clipboard text with LF line breaks", () => {
    expect(
      importPastedComposerText(clipboard({ "text/plain": "x\r\n\r\ny\rz" }), () => new Map()),
    ).toBe("x\n\ny\nz");
    const location = new URL("https://convene.test:8443/");
    vi.stubGlobal("window", { location });
    const url = threadChipCopyTarget(thread, "Title", location.origin).value;
    const paste = clipboard({ "text/plain": url + " \r\n\n" });
    expect(importPastedComposerText(paste, importAll([]))).toBe(chip("Thread") + " \n\n");
    expect(importPastedComposerText(paste, () => new Map())).toBe(url + " \n\n");
  });
});
