import "@culmen/css/document-editor.css";
import {
  describeDocumentEditor,
  type DocumentEditorContract,
} from "@culmen/conformance/document-editor";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { DocumentEditor, type DocumentChange } from "./document-editor.tsx";

describeDocumentEditor(
  (props, container) => render(() => <DocumentEditor {...props} />, container),
  (props, container) => {
    const [current, setCurrent] = createSignal<DocumentEditorContract>(props);
    const dispose = render(() => <DocumentEditor {...current()} />, container);
    flush();
    return {
      update: (next) => {
        setCurrent((previous) => ({ ...previous, ...next }));
        flush();
      },
      dispose,
    };
  },
);

const change = (id: string, before: string): DocumentChange => ({
  id,
  before,
  after: "New",
  by: { kind: "agent", id: "planner" },
});

test("shows a change that the app adds in place", () => {
  const [draft, setDraft] = createStore({ changes: [change("one", "First")] });
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <DocumentEditor
        aria-label="Notes"
        value={"First\n\nSecond\n"}
        changes={draft.changes}
        onKeep={() => {}}
      />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  expect(host.textContent).toContain("Change 1 of 1");
  setDraft((next) => {
    next.changes.push(change("two", "Second"));
  });
  flush();
  expect(host.textContent).toContain("Change 1 of 2");
});

test("hands over its ref and calls the app's own focus handler", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const onFocusIn = vi.fn();
  const ref = vi.fn();
  const dispose = render(
    () => <DocumentEditor aria-label="Notes" ref={ref} onFocusIn={onFocusIn} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  host.querySelector<HTMLElement>("button")!.focus();
  expect(onFocusIn).toHaveBeenCalledOnce();
  expect(ref).toHaveBeenCalledExactlyOnceWith(host.querySelector(".culmen-document-editor"));
});
