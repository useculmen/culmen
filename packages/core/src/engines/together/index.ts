import type { Actor } from "../runs/events.ts";

export type TextPlace = string;

export interface TextWrite {
  from?: string;
  by?: Actor;
}

export interface SharedText {
  read: () => string;
  write: (next: string, write?: TextWrite) => void;
  placeAt: (offset: number) => TextPlace;
  offsetOf: (place: TextPlace) => number | null;
  subscribe: (listener: () => void) => () => void;
  undo: () => boolean;
  redo: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export type RecordPatch<T extends { id: string }> =
  | { type: "added"; id: string; after: T }
  | { type: "removed"; id: string; before: T }
  | { type: "changed"; id: string; before: Partial<T>; after: Partial<T> };

export interface SharedRecords<T extends { id: string }> {
  records: () => readonly T[];
  change: (patches: readonly RecordPatch<T>[], by?: Actor) => void;
  subscribe: (listener: (ids: readonly string[]) => void) => () => void;
}

export interface SharedPerson<Place> extends Actor {
  key: string;
  place: Place | null;
}

export interface SharedPeople<Place> {
  others: () => readonly SharedPerson<Place>[];
  moveTo: (place: Place | null) => void;
  subscribe: (listener: () => void) => () => void;
}
export * from "./steps.ts";
export * from "./presence.ts";
