import "@culmen/css/prompt-editor.css";
import { describePromptEditor, type PromptEditorContract } from "@culmen/conformance/prompt-editor";
import type { PromptValue } from "@culmen/core";
import { Activity, StrictMode, useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import "../emoji-picker/emoji-panel.tsx";
import { PromptEditor } from "./prompt-editor.tsx";
import type { PromptEditorProps } from "./types.ts";

const view = ({ class: className, ...props }: PromptEditorContract) => (
  <PromptEditor {...props} className={className} />
);

describePromptEditor(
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

const noChoices = { attachments: [], tools: [] };

const ada = { type: "mention", value: "ada", label: "Ada" };

const fieldOf = () => document.querySelector<HTMLElement>(".culmen-prompt-editor__field")!;

const shown = () => fieldOf().textContent.replaceAll("\u200b", "");

let dispose: (() => void) | undefined;

const show = (props: Partial<PromptEditorProps>) => {
  dispose = mount(<PromptEditor aria-label="Prompt" {...props} />, document.body);
  return fieldOf();
};

const type = async (keys: string) => {
  if (document.activeElement !== fieldOf()) await userEvent.click(fieldOf());
  await userEvent.keyboard(keys);
  await new Promise((resolve) => requestAnimationFrame(resolve));
};

describe("PromptEditor in React", () => {
  afterEach(() => {
    dispose?.();
    dispose = undefined;
    document.body.replaceChildren();
  });

  test("clears a sent prompt with tokens without a word, and undo brings it back", async () => {
    const said: string[] = [];
    const observer = new MutationObserver(() =>
      said.push(...[...document.querySelectorAll("[aria-live]")].map((node) => node.textContent)),
    );
    const warn = vi.spyOn(console, "warn");
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    show({ defaultValue: ["Ask ", ada, " now"], onSubmit, onValueChange });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    await type("{End}{Enter}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      "Ask [@Ada](mention:ada) now",
      noChoices,
    );
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
      [],
      expect.objectContaining({ reason: "submit" }),
    );
    expect(shown()).toBe("");
    await type("Next");
    expect(shown()).toBe("Next");
    await type("{Enter}");
    expect(onSubmit).toHaveBeenLastCalledWith(["Next"], "Next", noChoices);
    expect(shown()).toBe("");
    await type("{ControlOrMeta>}zzz{/ControlOrMeta}");
    expect(shown()).toBe("Ask Ada mention now");
    await new Promise((resolve) => setTimeout(resolve, 300));
    observer.disconnect();
    expect(said.filter((text) => text.includes("Removed"))).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  test("undo brings back a sent prompt without tokens", async () => {
    const onSubmit = vi.fn();
    show({ onSubmit });
    await type("One{Enter}");
    expect(shown()).toBe("");
    await type("{ControlOrMeta>}z{/ControlOrMeta}");
    expect(shown()).toBe("One");
    await type("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  test("works in strict mode", async () => {
    const onSubmit = vi.fn();
    const App = () => {
      const [value, setValue] = useState<PromptValue>([]);
      return (
        <PromptEditor
          aria-label="Prompt"
          value={value}
          onValueChange={setValue}
          onSubmit={onSubmit}
          emoji
          formatting="open"
          improve={async () => "Better"}
          complete={async () => " later"}
          completionDelay={0}
        />
      );
    };
    dispose = mount(
      <StrictMode>
        <App />
      </StrictMode>,
      document.body,
    );
    await type("Hi");
    await vi.waitFor(() =>
      expect(document.querySelectorAll(".culmen-prompt-editor__completion")).toHaveLength(1),
    );
    await type("{Tab}");
    expect(shown()).toBe("Hi later");
    await userEvent.click(document.querySelector(".culmen-prompt-editor__improve")!);
    await vi.waitFor(() => expect(shown()).toBe("Better"));
    await type("{Enter}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["Better"], "Better", noChoices);
  });

  test("keeps its text and still sends after an Activity hides and shows it", async () => {
    const onSubmit = vi.fn();
    const { dispose: remove, set } = mountWith<"visible" | "hidden">(
      "visible",
      (mode) => (
        <Activity mode={mode}>
          <PromptEditor aria-label="Prompt" onSubmit={onSubmit} history={[["Earlier"]]} />
        </Activity>
      ),
      document.body,
    );
    dispose = remove;
    await type("Draft");
    set("hidden");
    await new Promise((resolve) => setTimeout(resolve, 50));
    set("visible");
    expect(shown()).toBe("Draft");
    await type("{End}ed{Enter}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(["Drafted"], "Drafted", noChoices);
    await type("{ArrowUp}");
    expect(shown()).toBe("Earlier");
  });

  test("hands the field its ref, and the app's own key handler comes first", async () => {
    const ref = { current: null as HTMLDivElement | null };
    const field = show({
      ref,
      history: [["Earlier"]],
      onKeyDown: (event) => {
        if (event.key === "ArrowUp") event.preventDefault();
      },
    });
    expect(ref.current).toBe(field);
    await type("{ArrowUp}");
    expect(shown()).toBe("");
    dispose!();
    dispose = undefined;
    expect(ref.current).toBeNull();
  });

  test("shows the old text when the app refuses a change", async () => {
    let refuse = false;
    show({
      onValueChange: (_value, details) => {
        if (refuse) details.cancel();
      },
    });
    await type("Keep");
    refuse = true;
    await type("x");
    expect(shown()).toBe("Keep");
    refuse = false;
    await type("s");
    expect(shown()).toBe("Keeps");
  });

  test("keeps its elements when the app passes an equal value as new objects", () => {
    const { dispose: remove, set } = mountWith(
      0,
      () => <PromptEditor aria-label="Prompt" value={["Ask ", { ...ada }]} />,
      document.body,
    );
    dispose = remove;
    const token = document.querySelector("[data-token-type]");
    set(1);
    expect(document.querySelector("[data-token-type]")).toBe(token);
  });
});
