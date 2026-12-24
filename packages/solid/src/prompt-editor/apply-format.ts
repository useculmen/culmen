import { formatPrompt, type PromptFormat, type PromptRange, type PromptValue } from "@culmen/core";
import { flush } from "solid-js";
import { placeOf } from "./place-of.ts";
import type { TokenInputController, TokenInputValue } from "@ui-sdk/solid/token-input";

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
