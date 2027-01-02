import "@culmen/css/prompt-editor.css";
import { promptToText, type PromptValue } from "@culmen/core";
import { describePromptEditor, type PromptEditorContract } from "@culmen/conformance/prompt-editor";
import { render } from "@solidjs/web";
import { toText } from "@ui-sdk/solid/token-input";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import "../emoji-picker/emoji-panel.tsx";
import { PromptEditor } from "./prompt-editor.tsx";

describePromptEditor(
  (props, container) => {
    const dispose = render(() => <PromptEditor {...props} />, container);
    flush();
    return dispose;
  },
  (props, container) => {
    const [current, setCurrent] = createSignal<PromptEditorContract>(props);
    const dispose = render(() => <PromptEditor {...current()} />, container);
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

test("writes a prompt as the text UI SDK's token codec writes", () => {
  const values: PromptValue[] = [
    [],
    ["plain [text] with (brackets)"],
    ["Ask ", { type: "mention", value: "ada", label: "Ada Lovelace" }, " now"],
    [
      "see [@x](y:z) and C:\\",
      { type: "file", value: "a(1).ts", label: "[draft] a\\b", status: "pending" },
      { type: "command", value: "fix", label: "fix" },
      "\\[@ end\\",
    ],
  ];
  for (const value of values) expect(promptToText(value)).toBe(toText([...value]));
});
