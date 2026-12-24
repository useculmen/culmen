import type { TokenInputController, TokenInputValue } from "@ui-sdk/core/token-input";
import { formatPrompt, type PromptFormat, type PromptRange } from "../../prompt-format.ts";
import { placeOf } from "../../prompt-place.ts";
import type { PromptValue } from "../../prompt.ts";

export const applyFormat = (
  controller: TokenInputController,
  value: PromptValue,
  range: PromptRange,
  format: PromptFormat,
  drawn: (edit: () => boolean) => boolean,
) => {
  const editor = controller.editor.element;
  if (!editor) return;
  const edit = formatPrompt(value, range, format);
  editor.focus({ preventScroll: true });
  if (!drawn(() => controller.insert(edit.content as TokenInputValue, { at: edit.range }))) return;
  getSelection()?.setBaseAndExtent(
    ...placeOf(editor, edit.selection.start),
    ...placeOf(editor, edit.selection.end),
  );
};
