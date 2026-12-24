export interface WhiteboardPoint {
  x: number;
  y: number;
}

export interface WhiteboardEnd extends WhiteboardPoint {
  object?: string;
}

interface WhiteboardItem {
  id: string;
  kind: string;
  order: string;
  parent?: string;
}

export interface WhiteboardBox extends WhiteboardItem, WhiteboardPoint {
  width: number;
  height: number;
  rotation?: number;
}

export interface WhiteboardConnector extends WhiteboardItem {
  from: WhiteboardEnd;
  to: WhiteboardEnd;
}

export type WhiteboardObject = WhiteboardBox | WhiteboardConnector;

export interface WhiteboardContent<O extends WhiteboardObject = WhiteboardObject> {
  version: 1;
  objects: readonly O[];
}

export const isWhiteboardConnector = (object: WhiteboardObject): object is WhiteboardConnector =>
  "from" in object && "to" in object;
