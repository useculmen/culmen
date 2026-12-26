export interface WhiteboardPoint {
  x: number;
  y: number;
}

export interface WhiteboardEnd extends WhiteboardPoint {
  object?: string;
}

interface WhiteboardEntry {
  id: string;
  kind: string;
  order: string;
  parent?: string;
  group?: string;
}

export interface WhiteboardBox extends WhiteboardEntry, WhiteboardPoint {
  width: number;
  height: number;
  rotation?: number;
}

export interface WhiteboardEnds extends WhiteboardEntry {
  from: WhiteboardEnd;
  to: WhiteboardEnd;
}

export type WhiteboardObject = WhiteboardBox | WhiteboardEnds;

export const whiteboardColors = [
  "gray",
  "yellow",
  "orange",
  "pink",
  "blue",
  "teal",
  "green",
] as const;

export type WhiteboardColor = (typeof whiteboardColors)[number];

export const whiteboardForms = ["rectangle", "ellipse", "diamond"] as const;

export type WhiteboardForm = (typeof whiteboardForms)[number];

export const whiteboardLines = ["elbow", "curved", "straight"] as const;

export type WhiteboardLine = (typeof whiteboardLines)[number];

export const whiteboardArrows = ["end", "both", "none"] as const;

export type WhiteboardArrows = (typeof whiteboardArrows)[number];

export const whiteboardThicknesses = ["thin", "medium", "thick"] as const;

export type WhiteboardThickness = (typeof whiteboardThicknesses)[number];

interface WhiteboardDrawing extends Omit<WhiteboardBox, "kind" | "rotation"> {
  text?: string;
}

export interface WhiteboardNote extends WhiteboardDrawing {
  kind: "note";
  color?: WhiteboardColor;
}

export interface WhiteboardText extends WhiteboardDrawing {
  kind: "text";
}

export interface WhiteboardShape extends WhiteboardDrawing {
  kind: "shape";
  form: WhiteboardForm;
  color?: WhiteboardColor;
}

export interface WhiteboardFrame extends WhiteboardDrawing {
  kind: "frame";
}

export interface WhiteboardStroke extends WhiteboardDrawing {
  kind: "stroke";
  points: readonly number[];
  color?: WhiteboardColor;
  thickness?: WhiteboardThickness;
}

export interface WhiteboardImage extends WhiteboardDrawing {
  kind: "image";
  src: string;
}

export interface WhiteboardCustom<Data = unknown> extends WhiteboardDrawing {
  kind: "custom";
  type: string;
  data?: Data;
}

export interface WhiteboardCustomFields<Data = unknown> {
  text?: string | undefined;
  data?: Data | undefined;
}

export type ChangeWhiteboardCustom = (fields: WhiteboardCustomFields) => boolean;

export interface WhiteboardCustomKind {
  id: string;
  label: string;
  width: number;
  height: number;
  start?: WhiteboardCustomFields;
  describe?(item: WhiteboardCustom): string;
  onOpen?(item: WhiteboardCustom, change: ChangeWhiteboardCustom): void;
}

export interface WhiteboardConnector extends WhiteboardEnds {
  kind: "connector";
  text?: string;
  color?: WhiteboardColor;
  line?: WhiteboardLine;
  arrows?: WhiteboardArrows;
}

export type WhiteboardBoxItem =
  | WhiteboardNote
  | WhiteboardText
  | WhiteboardShape
  | WhiteboardFrame
  | WhiteboardStroke
  | WhiteboardImage
  | WhiteboardCustom;

export type WhiteboardItem = WhiteboardBoxItem | WhiteboardConnector;

export interface WhiteboardContent<O extends WhiteboardObject = WhiteboardObject> {
  version: 1;
  objects: readonly O[];
}

export const hasEnds = (object: WhiteboardObject): object is WhiteboardEnds =>
  "from" in object && "to" in object;
