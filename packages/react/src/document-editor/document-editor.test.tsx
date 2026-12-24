import "@culmen/css/document-editor.css";
import {
  describeDocumentEditor,
  type DocumentEditorContract,
} from "@culmen/conformance/document-editor";
import { Activity, createRef, StrictMode, useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { clipboardEvent } from "@culmen/conformance/clipboard";
import { mount, mountWith } from "../story-support/mount.tsx";
import { DocumentEditor } from "./document-editor.tsx";
import type { DocumentEditorProps } from "./types.ts";

const view = ({ class: className, ...props }: DocumentEditorContract) => (
  <DocumentEditor {...props} className={className} />
);

describeDocumentEditor(
  (props, container) => mount(view(props), container),
  (first, container) => {
    let props = first;
    const { dispose, set } = mountWith(props, view, container);
    return {
      update: (next) => {
        props = { ...props, ...next };
        set(props);
      },
      dispose,
    };
  },
);

const field = () => document.querySelector<HTMLElement>("[role=textbox][contenteditable]")!;

const ready = async () => {
  await vi.waitFor(() => expect(field()).not.toBeNull());
  return field();
};

const text = () => field().textContent;

const undoKeys = "{ControlOrMeta>}z{/ControlOrMeta}";

const typeAtEnd = async (keys: string) => {
  field().focus();
  getSelection()!.selectAllChildren(field().lastElementChild!);
  getSelection()!.collapseToEnd();
  await userEvent.keyboard(keys);
};

const imageName = () => document.querySelector(".culmen-document-editor__file")?.textContent;

const addImage = async (description: string) => {
  const input = document.querySelector<HTMLInputElement>(
    ".culmen-document-editor__form input:not([type=file])",
  )!;
  expect(input.value).toBe("");
  await userEvent.fill(input, description);
  await userEvent.click(document.querySelector(".culmen-document-editor__form [type=submit]")!);
};

let dispose: (() => void) | undefined;

const show = (props: Partial<DocumentEditorProps> = {}) => {
  dispose = mount(<DocumentEditor aria-label="Plan" {...props} />, document.body);
  return ready();
};

describe("DocumentEditor in React", () => {
  afterEach(() => {
    dispose?.();
    dispose = undefined;
    document.body.replaceChildren();
  });

  test("strict mode keeps one editor, which reports a letter once", async () => {
    const onValueChange = vi.fn();
    const App = () => {
      const [value, setValue] = useState("Plan");
      return (
        <DocumentEditor
          aria-label="Plan"
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            setValue(next);
          }}
        />
      );
    };
    dispose = mount(
      <StrictMode>
        <App />
      </StrictMode>,
      document.body,
    );
    await ready();
    await typeAtEnd("ab");
    expect(onValueChange.mock.calls).toEqual([["Plana"], ["Planab"]]);
    expect(document.querySelectorAll(".ProseMirror")).toHaveLength(1);
    expect(text()).toBe("Planab");
    await userEvent.keyboard("{Enter}/tab");
    await vi.waitFor(() => expect(document.querySelectorAll("[role=option]")).toHaveLength(1));
    await userEvent.keyboard("{Enter}");
    expect(field().querySelectorAll("th")).toHaveLength(3);
  });

  test("an Activity that hides and shows it keeps the text, the caret and undo", async () => {
    const onValueChange = vi.fn();
    const { dispose: remove, set } = mountWith<"visible" | "hidden">(
      "visible",
      (mode) => (
        <Activity mode={mode}>
          <DocumentEditor aria-label="Plan" defaultValue="Plan" onValueChange={onValueChange} />
        </Activity>
      ),
      document.body,
    );
    dispose = remove;
    await ready();
    await typeAtEnd(" more");
    set("hidden");
    await new Promise((resolve) => setTimeout(resolve, 50));
    set("visible");
    await vi.waitFor(() => expect(text()).toBe("Plan more"));
    field().focus();
    await userEvent.keyboard("s");
    expect(text()).toBe("Plan mores");
    await userEvent.keyboard(undoKeys);
    expect(onValueChange).toHaveBeenLastCalledWith("Plan", expect.anything());
    await userEvent.keyboard("/");
    expect(text()).toBe("Plan/");
  });

  test("shows the old text when the app refuses a change", async () => {
    let refuses = true;
    await show({
      defaultValue: "Plan",
      onValueChange: (_value, details) => {
        if (refuses) details.cancel();
      },
    });
    await typeAtEnd("x");
    expect(text()).toBe("Plan");
    refuses = false;
    await userEvent.keyboard("s");
    expect(text()).toBe("Plans");
  });

  test("keeps the caret when the app passes equal changes and comments as new objects", async () => {
    const { dispose: remove, set } = mountWith(
      0,
      () => (
        <DocumentEditor
          aria-label="Plan"
          value="We launch on Tuesday."
          changes={[
            { id: "day", before: "Tuesday", after: "Friday", by: { kind: "agent", id: "a" } },
          ]}
          comments={[{ id: "we", quote: "We launch" }]}
          onKeep={() => {}}
        />
      ),
      document.body,
    );
    dispose = remove;
    await ready();
    field().focus();
    const words = field().querySelector("[data-comment]")!.firstChild!;
    getSelection()!.collapse(words, 4);
    const before = [...document.body.querySelectorAll("*")];
    set(1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(before.filter((element) => !element.isConnected)).toEqual([]);
    expect(getSelection()!.anchorNode).toBe(words);
    expect(getSelection()!.anchorOffset).toBe(4);
  });

  test("runs a command pressed before the editor has loaded", async () => {
    dispose = mount(<DocumentEditor aria-label="Plan" defaultValue="Plan" />, document.body);
    expect(field()).toBeNull();
    document.querySelector<HTMLElement>('[aria-label="Bulleted list"]')!.click();
    await ready();
    await vi.waitFor(() => expect(field().querySelector("li")).not.toBeNull());
    expect(document.activeElement).toBe(field());
  });

  test("asks for a description of each of two pasted images, then goes back to the text", async () => {
    const page = await show({ uploadImage: async ({ name }) => `/files/${name}` });
    await userEvent.click(page);
    const transfer = new DataTransfer();
    for (const name of ["one.png", "two.png"])
      transfer.items.add(new File(["x"], name, { type: "image/png" }));
    page.dispatchEvent(clipboardEvent("paste", transfer));
    await vi.waitFor(() => expect(imageName()).toBe("one.png"));
    await addImage("First");
    await vi.waitFor(() => expect(imageName()).toBe("two.png"));
    await addImage("Second");
    await vi.waitFor(() => expect(document.querySelector("form")).toBeNull());
    expect([...page.querySelectorAll("[title]")].map(({ textContent }) => textContent)).toEqual([
      "First",
      "Second",
    ]);
    await vi.waitFor(() => expect(document.activeElement).toBe(page));
  });

  test("hands over its ref and calls the app's own focus handler", async () => {
    const ref = createRef<HTMLDivElement>();
    const onFocus = vi.fn();
    const page = await show({ ref, onFocus, id: "plan" });
    page.focus();
    expect(ref.current).toBe(document.querySelector("#plan"));
    expect(onFocus).toHaveBeenCalled();
    dispose!();
    dispose = undefined;
    expect(ref.current).toBeNull();
  });
});
