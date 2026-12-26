import type { whiteboardMessages } from "../../messages/whiteboard.ts";
import type { TranslateGroup, ValuesOf } from "../../translate.ts";
import {
  whiteboardArrows,
  whiteboardColors,
  whiteboardForms,
  whiteboardLines,
  whiteboardThicknesses,
  type WhiteboardArrows,
  type WhiteboardColor,
  type WhiteboardCustom,
  type WhiteboardCustomKind,
  type WhiteboardForm,
  type WhiteboardItem,
  type WhiteboardLine,
  type WhiteboardThickness,
} from "./contract.ts";
import type { WhiteboardLayer } from "./order.ts";

export const whiteboardTools = [
  "select",
  "note",
  "text",
  "rectangle",
  "ellipse",
  "diamond",
  "connector",
  "pen",
  "frame",
] as const;

type BuiltInTool = (typeof whiteboardTools)[number];

export type WhiteboardCustomTool = `custom:${string}`;

export type WhiteboardTool = BuiltInTool | WhiteboardCustomTool;

export type WhiteboardAddTool = Exclude<WhiteboardTool, "select">;

type Messages = typeof whiteboardMessages;
type MessageName = {
  [Name in keyof Messages]: ValuesOf<Messages[Name]> extends [] ? Name : never;
}[keyof Messages];
export type Translate = TranslateGroup<Messages>;

const toolNames = {
  select: "whiteboard.toolSelect",
  note: "whiteboard.toolNote",
  text: "whiteboard.toolText",
  rectangle: "whiteboard.toolRectangle",
  ellipse: "whiteboard.toolEllipse",
  diamond: "whiteboard.toolDiamond",
  connector: "whiteboard.toolConnector",
  pen: "whiteboard.toolPen",
  frame: "whiteboard.toolFrame",
} as const satisfies Record<BuiltInTool, MessageName>;

type Kinds = readonly WhiteboardCustomKind[];

export const isCustomTool = (tool: WhiteboardTool): tool is WhiteboardCustomTool =>
  tool.startsWith("custom:");

export const customToolOf = ({ id }: Pick<WhiteboardCustomKind, "id">): WhiteboardCustomTool =>
  `custom:${id}`;

export const customKindOf = <K extends WhiteboardCustomKind>(
  kinds: readonly K[],
  { type }: Pick<WhiteboardCustom, "type">,
) => kinds.find(({ id }) => id === type);

export const toolNameOf = (tool: WhiteboardTool, t: Translate, kinds: Kinds) =>
  isCustomTool(tool)
    ? (kinds.find((kind) => customToolOf(kind) === tool)?.label ?? t("whiteboard.object"))
    : t(toolNames[tool]);

export const kindNameOf = (item: WhiteboardItem, t: Translate, kinds: Kinds = []) =>
  item.kind === "custom"
    ? (customKindOf(kinds, item)?.label ?? t("whiteboard.object"))
    : item.kind === "stroke" || item.kind === "image"
      ? t(`whiteboard.${item.kind}`)
      : t(toolNames[item.kind === "shape" ? item.form : item.kind]);

export const itemLabel = (
  item: WhiteboardItem,
  t: Translate,
  kinds: Kinds,
  itemOf: (id: string) => WhiteboardItem | undefined,
  mates: readonly string[] = [],
): string => {
  if (mates.length > 1)
    return t("whiteboard.inGroup", {
      label: itemLabel(item, t, kinds, itemOf),
      count: mates.length,
    });
  const kind = kindNameOf(item, t, kinds);
  if (item.kind === "connector") {
    const [from, to] = [item.from, item.to].map(({ object }) => {
      const end = object === undefined ? undefined : itemOf(object);
      return end ? end.text || kindNameOf(end, t, kinds) : t("whiteboard.nothing");
    });
    const joined = t("whiteboard.joined", { kind, from: from!, to: to! });
    return item.text ? t("whiteboard.named", { kind: joined, text: item.text }) : joined;
  }
  const more = item.kind === "custom" ? customKindOf(kinds, item)?.describe?.(item) : undefined;
  if (more)
    return t("whiteboard.named", { kind, text: [item.text, more].filter(Boolean).join(", ") });
  if (item.kind === "stroke" && !item.text) return kind;
  return item.text
    ? t("whiteboard.named", { kind, text: item.text })
    : t(item.kind === "image" ? "whiteboard.undescribed" : "whiteboard.unnamed", { kind });
};

export const editNameOf = (
  items: readonly WhiteboardItem[],
  kinds: Kinds,
): MessageName | undefined => {
  const [item, ...others] = items;
  if (!item || item.kind === "stroke" || others.length > 0) return undefined;
  if (item.kind === "image") return "whiteboard.describe";
  if (item.kind !== "custom") return "whiteboard.write";
  return customKindOf(kinds, item)?.onOpen ? "whiteboard.open" : undefined;
};

export type WhiteboardMenuAction =
  | { type: "color"; color: WhiteboardColor }
  | { type: "form"; form: WhiteboardForm }
  | { type: "line"; line: WhiteboardLine }
  | { type: "thickness"; thickness: WhiteboardThickness }
  | { type: "arrows"; arrows: WhiteboardArrows }
  | { type: "arrange"; layer: WhiteboardLayer }
  | { type: "duplicate" | "group" | "ungroup" }
  | { type: "move" | "resize"; x: number; y: number };

export interface WhiteboardCommand {
  label: MessageName;
  action: WhiteboardMenuAction;
}

export interface WhiteboardSubmenu {
  label: MessageName;
  staysOpen: boolean;
  items: readonly WhiteboardCommand[];
}

const colors: WhiteboardSubmenu = {
  label: "whiteboard.color",
  staysOpen: false,
  items: whiteboardColors.map((color) => ({
    label: `whiteboard.${color}`,
    action: { type: "color", color },
  })),
};

const forms: WhiteboardSubmenu = {
  label: "whiteboard.form",
  staysOpen: false,
  items: whiteboardForms.map((form) => ({
    label: toolNames[form],
    action: { type: "form", form },
  })),
};

const thicknesses: WhiteboardSubmenu = {
  label: "whiteboard.thickness",
  staysOpen: false,
  items: whiteboardThicknesses.map((thickness) => ({
    label: `whiteboard.${thickness}`,
    action: { type: "thickness", thickness },
  })),
};

export interface WhiteboardPen {
  color?: WhiteboardColor;
  thickness: WhiteboardThickness;
}

interface PenChoice {
  value: string;
  label: MessageName;
  pen: { color: WhiteboardColor | undefined } | { thickness: WhiteboardThickness };
}

export const colorIn = (value: string) => whiteboardColors.find((color) => color === value);

export const thicknessIn = (value: string) =>
  whiteboardThicknesses.find((thickness) => thickness === value);

export const whiteboardPenChoices: readonly PenChoice[] = [
  { value: "plain", label: "whiteboard.plain", pen: { color: undefined } },
  ...whiteboardColors.map((color) => ({
    value: color,
    label: `whiteboard.${color}` as const,
    pen: { color },
  })),
  ...whiteboardThicknesses.map((thickness) => ({
    value: thickness,
    label: `whiteboard.${thickness}` as const,
    pen: { thickness },
  })),
];

const lines: WhiteboardSubmenu = {
  label: "whiteboard.line",
  staysOpen: false,
  items: whiteboardLines.map((line) => ({
    label: `whiteboard.${line}`,
    action: { type: "line", line },
  })),
};

const arrows: WhiteboardSubmenu = {
  label: "whiteboard.arrows",
  staysOpen: false,
  items: whiteboardArrows.map((ends) => ({
    label: `whiteboard.arrows-${ends}`,
    action: { type: "arrows", arrows: ends },
  })),
};

export const coloredKinds: ReadonlySet<WhiteboardItem["kind"]> = new Set([
  "note",
  "shape",
  "connector",
  "stroke",
]);

const isJoined = (item: WhiteboardItem, itemOf: (id: string) => unknown) =>
  item.kind === "connector" &&
  [item.from, item.to].every(({ object }) => object !== undefined && itemOf(object));

const arrange: WhiteboardSubmenu = {
  label: "whiteboard.arrange",
  staysOpen: false,
  items: (["front", "forward", "backward", "back"] as const).map((layer) => ({
    label: `whiteboard.${layer}` as const,
    action: { type: "arrange", layer },
  })),
};

const move: WhiteboardSubmenu = {
  label: "whiteboard.move",
  staysOpen: true,
  items: [
    { label: "whiteboard.left", action: { type: "move", x: -1, y: 0 } },
    { label: "whiteboard.right", action: { type: "move", x: 1, y: 0 } },
    { label: "whiteboard.up", action: { type: "move", x: 0, y: -1 } },
    { label: "whiteboard.down", action: { type: "move", x: 0, y: 1 } },
  ],
};

const size: WhiteboardSubmenu = {
  label: "whiteboard.size",
  staysOpen: true,
  items: [
    { label: "whiteboard.wider", action: { type: "resize", x: 1, y: 0 } },
    { label: "whiteboard.narrower", action: { type: "resize", x: -1, y: 0 } },
    { label: "whiteboard.taller", action: { type: "resize", x: 0, y: 1 } },
    { label: "whiteboard.shorter", action: { type: "resize", x: 0, y: -1 } },
  ],
};

const duplicate: WhiteboardCommand = {
  label: "whiteboard.duplicate",
  action: { type: "duplicate" },
};
const group: WhiteboardCommand = { label: "whiteboard.group", action: { type: "group" } };
const ungroup: WhiteboardCommand = { label: "whiteboard.ungroup", action: { type: "ungroup" } };

export const whiteboardCommands = (
  items: readonly WhiteboardItem[],
  groups: ReadonlyMap<string, readonly string[]>,
): readonly WhiteboardCommand[] => {
  const ids = new Set(items.map(({ id }) => id));
  const mates = groups.get(items[0]?.group ?? "") ?? [];
  const isOneGroup = mates.length === ids.size && mates.every((id) => ids.has(id));
  return [
    duplicate,
    ...(items.length > 1 && !isOneGroup ? [group] : []),
    ...(items.some(({ group: id }) => groups.has(id ?? "")) ? [ungroup] : []),
  ];
};

export const whiteboardMenu = (
  items: readonly WhiteboardItem[],
  itemOf: (id: string) => WhiteboardItem | undefined,
): readonly WhiteboardSubmenu[] => [
  ...(items.some(({ kind }) => coloredKinds.has(kind)) ? [colors] : []),
  ...(items.some(({ kind }) => kind === "shape") ? [forms] : []),
  ...(items.some(({ kind }) => kind === "stroke") ? [thicknesses] : []),
  ...(items.some(({ kind }) => kind === "connector") ? [lines, arrows] : []),
  arrange,
  ...(items.every((item) => isJoined(item, itemOf)) ? [] : [move]),
  ...(items.every(({ kind }) => kind === "connector") ? [] : [size]),
];
