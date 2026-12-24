import type { documentEditorMessages, TranslateGroup } from "@culmen/core";
import type { DocumentBlock } from "@culmen/core/engines/document";

export const blockName = (
  block: DocumentBlock,
  t: TranslateGroup<typeof documentEditorMessages>,
): string => {
  if (block === "paragraph") return t("documentEditor.paragraph");
  if (block === "code") return t("documentEditor.codeBlock");
  return t("documentEditor.heading", { level: block.at(-1)! });
};
