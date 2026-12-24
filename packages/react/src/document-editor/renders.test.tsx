import "@culmen/css/document-editor.css";
import { documentChanges, documentText } from "@culmen/conformance/samples/document";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { DocumentEditor } from "./document-editor.tsx";
import type { DocumentEditorProps } from "./types.ts";

const text = "Fix-the-retry-in-it.";

const freshProps = () =>
  ({
    "aria-label": "Plan",
    changes: structuredClone(documentChanges),
    comments: [{ id: "a", quote: "the pilot had" }],
    resolveImage: () => null,
    uploadImage: async () => "",
    onKeep: () => {},
    onUndo: () => {},
    onComment: () => {},
    onCommentPress: () => {},
    onCommentsChange: () => {},
  }) satisfies DocumentEditorProps;

function Controlled() {
  const [value, setValue] = useState(documentText);
  return <DocumentEditor {...freshProps()} value={value} onValueChange={setValue} />;
}

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
});

const drawnWhile = async (act: () => Promise<void>) => {
  const watched = globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  const drawn: string[] = [];
  watched.drawn = drawn;
  await act();
  await new Promise((resolve) => setTimeout(resolve, 100));
  watched.drawn = undefined;
  return Object.fromEntries(
    [...Map.groupBy(drawn, (name) => name)].map(([name, times]) => [name, times.length]),
  );
};

const field = () => document.querySelector<HTMLElement>("[contenteditable]");

const caretIn = async (element: ReactNode, selector: string) => {
  dispose = mount(element, document.body);
  await vi.waitFor(() => expect(field()).not.toBeNull());
  const part = field()!.querySelector(selector)!;
  await userEvent.click(part);
  getSelection()!.selectAllChildren(part);
  getSelection()!.collapseToEnd();
  await new Promise((resolve) => setTimeout(resolve, 200));
  return part;
};

describe("DocumentEditor renders", () => {
  test("typing 20 characters renders nothing when the editor holds its own text", async () => {
    const part = await caretIn(
      <DocumentEditor {...freshProps()} defaultValue={documentText} />,
      "p",
    );
    await userEvent.keyboard("a");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await drawnWhile(() => userEvent.keyboard(text))).toEqual({});
    expect(part.textContent).toContain(`a${text}`);
  });

  test("the first character renders only the undo button", async () => {
    await caretIn(<DocumentEditor {...freshProps()} defaultValue={documentText} />, "p");
    const drawn = await drawnWhile(() => userEvent.keyboard("a"));
    expect(drawn).toMatchObject({ Tool: 1 });
    expect(drawn).not.toHaveProperty("EditorToolbar");
    expect(drawn).not.toHaveProperty("DocumentEditor");
  });

  test("typing 20 characters into an app's own state renders only the editor itself", async () => {
    await caretIn(<Controlled />, "p");
    await userEvent.keyboard("a");
    await new Promise((resolve) => setTimeout(resolve, 100));
    const drawn = await drawnWhile(async () => {
      for (const letter of text) {
        await userEvent.keyboard(letter);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    });
    expect(drawn).toEqual({
      Controlled: 20,
      DocumentEditor: 20,
    });
  });
});
