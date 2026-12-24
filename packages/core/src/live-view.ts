export const liveViewStatuses = ["preparing", "running", "paused", "done", "failed"] as const;

export type LiveViewStatus = (typeof liveViewStatuses)[number];

export type LiveViewControl = "agent" | "person";

export interface ScreenPoint {
  x: number;
  y: number;
}

export const canControl = (status: LiveViewStatus) => status === "running" || status === "paused";

export const screenRoles = [
  "alert",
  "alertdialog",
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "combobox",
  "dialog",
  "form",
  "group",
  "heading",
  "img",
  "link",
  "list",
  "listitem",
  "navigation",
  "radio",
  "radiogroup",
  "region",
  "row",
  "rowheader",
  "searchbox",
  "status",
  "switch",
  "table",
  "text",
  "textbox",
] as const;

export type ScreenRole = (typeof screenRoles)[number];

export interface ScreenBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ScreenNode {
  id: string;
  role: ScreenRole;
  name?: string;
  description?: string;
  value?: string;
  options?: readonly string[];
  checked?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  multiline?: boolean;
  secret?: boolean;
  level?: number;
  box?: ScreenBox;
  children?: readonly ScreenNode[];
}

export type ScreenInput =
  | { type: "press"; id: string }
  | { type: "check"; id: string; checked: boolean }
  | { type: "change"; id: string; value: string }
  | { type: "focus"; id: string }
  | { type: "key"; id: string; key: "Enter" | "Escape" };

export const screenNodes = (tree: readonly ScreenNode[]): ScreenNode[] =>
  tree.flatMap((node) => [node, ...screenNodes(node.children ?? [])]);

const dialogRoles: readonly ScreenRole[] = ["dialog", "alertdialog"];

export const behindDialog = (tree: readonly ScreenNode[]): Set<string> => {
  const dialog = screenNodes(tree).findLast(({ role }) => dialogRoles.includes(role));
  if (!dialog) return new Set();
  const hidden = (nodes: readonly ScreenNode[]): string[] =>
    nodes.flatMap((node) =>
      node === dialog
        ? []
        : screenNodes(node.children ?? []).includes(dialog)
          ? hidden(node.children!)
          : [node.id],
    );
  return new Set(hidden(tree));
};

export const screenNews = (
  before: readonly ScreenNode[],
  now: readonly ScreenNode[],
): ScreenNode[] => {
  const known = new Map(screenNodes(before).map((node) => [node.id, screenText(node)]));
  return screenNodes(now).filter(
    (node) =>
      (dialogRoles.includes(node.role) && !known.has(node.id)) ||
      (["alert", "status"].includes(node.role) &&
        screenText(node) !== "" &&
        known.get(node.id) !== screenText(node)),
  );
};

export const screenText = ({ name, children = [] }: ScreenNode): string =>
  name || children.map(screenText).filter(Boolean).join(" ");
