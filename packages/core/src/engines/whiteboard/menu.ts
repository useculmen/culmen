import type { whiteboardMessages } from "../../messages/whiteboard.ts";
import type { TranslateGroup, ValuesOf } from "../../translate.ts";
import {
  whiteboardColors,
  whiteboardForms,
  type WhiteboardColor,
  type WhiteboardForm,
  type WhiteboardItem,
} from "./contract.ts";
import type { WhiteboardLayer } from "./order.ts";

export const whiteboardTools = [
  "select",
  "note",
  "text",
  "rectangle",
  "ellipse",
  "diamond",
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
  frame: "whiteboard.toolFrame",
} as const satisfies Record<WhiteboardTool, MessageName>;

export const kindNameOf = (item: WhiteboardItem, t: Translate) =>
  t(whiteboardToolNames[item.kind === "shape" ? item.form : item.kind]);

export const itemLabel = (item: WhiteboardItem, t: Translate) => {
  const kind = kindNameOf(item, t);
  return item.text
    ? t("whiteboard.named", { kind, text: item.text })
    : t("whiteboard.unnamed", { kind });
};

export type WhiteboardMenuAction =
  | { type: "color"; color: WhiteboardColor }
  | { type: "form"; form: WhiteboardForm }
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

const steps = [
  {
    label: "whiteboard.arrange",
    staysOpen: false,
    items: (["front", "forward", "backward", "back"] as const).map((layer) => ({
      label: `whiteboard.${layer}` as const,
      action: { type: "arrange", layer },
    })),
  },
  {
    label: "whiteboard.move",
    staysOpen: true,
    items: [
      { label: "whiteboard.left", action: { type: "move", x: -1, y: 0 } },
      { label: "whiteboard.right", action: { type: "move", x: 1, y: 0 } },
      { label: "whiteboard.up", action: { type: "move", x: 0, y: -1 } },
      { label: "whiteboard.down", action: { type: "move", x: 0, y: 1 } },
    ],
  },
  {
    label: "whiteboard.size",
    staysOpen: true,
    items: [
      { label: "whiteboard.wider", action: { type: "resize", x: 1, y: 0 } },
      { label: "whiteboard.narrower", action: { type: "resize", x: -1, y: 0 } },
      { label: "whiteboard.taller", action: { type: "resize", x: 0, y: 1 } },
      { label: "whiteboard.shorter", action: { type: "resize", x: 0, y: -1 } },
    ],
  },
] as const satisfies readonly WhiteboardSubmenu[];

export const whiteboardMenu = (items: readonly WhiteboardItem[]): readonly WhiteboardSubmenu[] => [
  ...(items.some(({ kind }) => kind === "note" || kind === "shape") ? [colors] : []),
  ...(items.some(({ kind }) => kind === "shape") ? [forms] : []),
  ...steps,
];
