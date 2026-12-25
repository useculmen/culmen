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
}

export interface WhiteboardBox extends WhiteboardEntry, WhiteboardPoint {
  width: number;
  height: number;
  rotation?: number;
}

export interface WhiteboardConnector extends WhiteboardEntry {
  from: WhiteboardEnd;
  to: WhiteboardEnd;
}

export type WhiteboardObject = WhiteboardBox | WhiteboardConnector;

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

export type WhiteboardItem = WhiteboardNote | WhiteboardText | WhiteboardShape | WhiteboardFrame;

export interface WhiteboardContent<O extends WhiteboardObject = WhiteboardObject> {
  version: 1;
  objects: readonly O[];
}

export const isWhiteboardConnector = (object: WhiteboardObject): object is WhiteboardConnector =>
  "from" in object && "to" in object;
