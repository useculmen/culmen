import type { WhiteboardColor, WhiteboardForm, WhiteboardItem } from "./contract.ts";
import type { WhiteboardSize } from "./place.ts";

export type WhiteboardTemplate = WhiteboardSize & {
  kind: WhiteboardItem["kind"];
  form?: WhiteboardForm;
  color?: WhiteboardColor;
  type?: string;
};

export const whiteboardTemplates = {
  note: { kind: "note", color: "yellow", width: 192, height: 192 },
  text: { kind: "text", width: 192, height: 32 },
  rectangle: { kind: "shape", form: "rectangle", width: 160, height: 96 },
  ellipse: { kind: "shape", form: "ellipse", width: 160, height: 96 },
  diamond: { kind: "shape", form: "diamond", width: 160, height: 160 },
  frame: { kind: "frame", width: 480, height: 320 },
} as const satisfies Record<string, WhiteboardTemplate>;
