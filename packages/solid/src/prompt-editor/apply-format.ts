import { formatPrompt, type PromptFormat, type PromptRange, type PromptValue } from "@culmen/core";
import { flush } from "solid-js";
import type { TokenInputController, TokenInputValue } from "@ui-sdk/solid/token-input";

const anchor = "\u200b";

const placeOf = (editor: HTMLElement, offset: number): [Node, number] => {
  let left = offset;
  for (const child of editor.childNodes) {
    if (child instanceof Text) {
      const length = child.data.replaceAll(anchor, "").length;
      if (left <= length) {
        let index = child.data.startsWith(anchor) ? 1 : 0;
        for (let passed = 0; passed < left; index += 1)
          if (child.data[index] !== anchor) passed += 1;
        return [child, index];
      }
      left -= length;
    } else if (!(child instanceof HTMLBRElement)) left -= 1;
  }
  return [editor, 0];
};

export const applyFormat = (
  controller: TokenInputController,
  value: PromptValue,
  range: PromptRange,
  format: PromptFormat,
) => {
  const editor = controller.editor.element;
  if (!editor) return;
  const edit = formatPrompt(value, range, format);
  editor.focus({ preventScroll: true });
  if (!controller.insert(edit.content as TokenInputValue, { at: edit.range })) return;
  flush();
  getSelection()?.setBaseAndExtent(
    ...placeOf(editor, edit.selection.start),
    ...placeOf(editor, edit.selection.end),
  );
};
