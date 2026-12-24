import type { documentEditorMessages } from "../../messages/document-editor.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { DocumentBlock, DocumentCommand } from "../document/contract.ts";

type Translate = TranslateGroup<typeof documentEditorMessages>;

export const documentBlocks = [
  "paragraph",
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "code",
] as const satisfies readonly DocumentBlock[];

export const documentStyles = [
  { style: "strong", keys: "Control+B Meta+B" },
  { style: "emphasis", keys: "Control+I Meta+I" },
  { style: "delete", keys: "Control+Shift+X Meta+Shift+X" },
  { style: "codeSpan", keys: "Control+E Meta+E" },
] as const;

export const documentLists = [
  { list: "bullet", keys: "Control+Shift+8 Meta+Shift+8" },
  { list: "ordered", keys: "Control+Shift+7 Meta+Shift+7" },
  { list: "task", keys: "Control+Shift+9 Meta+Shift+9" },
] as const;

export const documentTableCommands = [
  "row",
  "column",
  "deleteRow",
  "deleteColumn",
  "deleteTable",
] as const;

export const documentBlockName = (block: DocumentBlock, t: Translate): string => {
  if (block === "paragraph") return t("documentEditor.paragraph");
  if (block === "code") return t("documentEditor.codeBlock");
  return t("documentEditor.heading", { level: block.at(-1)! });
};

export type DocumentInsertName =
  | "heading1"
  | "heading2"
  | "heading3"
  | "paragraph"
  | "bullet"
  | "ordered"
  | "task"
  | "table"
  | "image"
  | "quote"
  | "code"
  | "rule";

export interface DocumentInsert {
  value: DocumentInsertName;
  label: string;
  command: DocumentCommand | null;
}

export const documentInserts = (isTable: boolean, t: Translate): readonly DocumentInsert[] => {
  const image: DocumentInsert = { value: "image", label: t("documentEditor.image"), command: null };
  if (isTable) return [image];
  return [
    ...(["heading1", "heading2", "heading3", "paragraph"] as const).map((block) => ({
      value: block,
      label: documentBlockName(block, t),
      command: { type: "block", block } as const,
    })),
    ...documentLists.map(({ list }) => ({
      value: list,
      label: t(`documentEditor.${list}`),
      command: { type: "list", list } as const,
    })),
    { value: "table", label: t("documentEditor.newTable"), command: { type: "table" } },
    image,
    { value: "quote", label: t("documentEditor.quote"), command: { type: "quote" } },
    {
      value: "code",
      label: documentBlockName("code", t),
      command: { type: "block", block: "code" },
    },
    { value: "rule", label: t("documentEditor.rule"), command: { type: "rule" } },
  ];
};

export const createImageUpload = () => {
  let current: symbol | undefined;
  return {
    leave: () => {
      current = undefined;
    },
    send: async (file: File, upload: (file: File) => Promise<string>) => {
      const mine = (current = Symbol());
      const src = await upload(file).catch(() => null);
      return current === mine ? { src } : undefined;
    },
  };
};
