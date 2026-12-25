import type { whiteboardMessages } from "../../messages/whiteboard.ts";
import type { TranslateGroup, ValuesOf } from "../../translate.ts";
import {
  whiteboardArrows,
  whiteboardColors,
  whiteboardForms,
  whiteboardLines,
  type WhiteboardArrows,
  type WhiteboardColor,
  type WhiteboardForm,
  type WhiteboardItem,
  type WhiteboardLine,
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
  "frame",
] as const;

export type WhiteboardTool = (typeof whiteboardTools)[number];

export type WhiteboardAddTool = Exclude<WhiteboardTool, "select">;

type Messages = typeof whiteboardMessages;
type MessageName = {
  [Name in keyof Messages]: ValuesOf<Messages[Name]> extends [] ? Name : never;
}[keyof Messages];
type Translate = TranslateGroup<Messages>;

export const whiteboardToolNames = {
  select: "whiteboard.toolSelect",
  note: "whiteboard.toolNote",
  text: "whiteboard.toolText",
  rectangle: "whiteboard.toolRectangle",
  ellipse: "whiteboard.toolEllipse",
  diamond: "whiteboard.toolDiamond",
  connector: "whiteboard.toolConnector",
  frame: "whiteboard.toolFrame",
} as const satisfies Record<WhiteboardTool, MessageName>;

export const kindNameOf = (item: WhiteboardItem, t: Translate) =>
  t(whiteboardToolNames[item.kind === "shape" ? item.form : item.kind]);

export const itemLabel = (
  item: WhiteboardItem,
  t: Translate,
  itemOf: (id: string) => WhiteboardItem | undefined,
): string => {
  const kind = kindNameOf(item, t);
  if (item.kind === "connector") {
    const [from, to] = [item.from, item.to].map(({ object }) => {
      const end = object === undefined ? undefined : itemOf(object);
      return end ? end.text || kindNameOf(end, t) : t("whiteboard.nothing");
    });
    const joined = t("whiteboard.joined", { kind, from: from!, to: to! });
    return item.text ? t("whiteboard.named", { kind: joined, text: item.text }) : joined;
  }
  return item.text
    ? t("whiteboard.named", { kind, text: item.text })
    : t("whiteboard.unnamed", { kind });
};

export type WhiteboardMenuAction =
  | { type: "color"; color: WhiteboardColor }
  | { type: "form"; form: WhiteboardForm }
  | { type: "line"; line: WhiteboardLine }
  | { type: "arrows"; arrows: WhiteboardArrows }
  | { type: "arrange"; layer: WhiteboardLayer }
  | { type: "move" | "resize"; x: number; y: number };

export interface WhiteboardSubmenu {
  label: MessageName;
  staysOpen: boolean;
  items: readonly { label: MessageName; action: WhiteboardMenuAction }[];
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
    label: whiteboardToolNames[form],
    action: { type: "form", form },
  })),
};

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

const isJoined = (item: WhiteboardItem) =>
  item.kind === "connector" && item.from.object !== undefined && item.to.object !== undefined;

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

export const whiteboardMenu = (items: readonly WhiteboardItem[]): readonly WhiteboardSubmenu[] => [
  ...(items.some(({ kind }) => kind !== "text" && kind !== "frame") ? [colors] : []),
  ...(items.some(({ kind }) => kind === "shape") ? [forms] : []),
  ...(items.some(({ kind }) => kind === "connector") ? [lines, arrows] : []),
  arrange,
  ...(items.every(isJoined) ? [] : [move]),
  ...(items.every(({ kind }) => kind === "connector") ? [] : [size]),
];
