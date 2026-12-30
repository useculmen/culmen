import type { YjsAwareness } from "@culmen/core/adapters/yjs";
import type { Actor } from "@culmen/core/engines/runs";
import * as Y from "yjs";

export const editors: readonly Actor[] = [
  { kind: "person", id: "you", name: "You" },
  { kind: "person", id: "tom", name: "Tom" },
  { kind: "agent", id: "planner", name: "Planner" },
];

export interface Place {
  doc: Y.Doc;
  awareness: YjsAwareness;
}

export const openPlaces = (count: number) => {
  const states = new Map<number, Record<string, unknown>>();
  const listeners = new Set<() => void>();
  let isOnline = true;

  const places = Array.from({ length: count }, (): Place => {
    const doc = new Y.Doc();
    return {
      doc,
      awareness: {
        clientID: doc.clientID,
        getStates: () => states,
        setLocalStateField: (name, value) => {
          states.set(doc.clientID, { ...states.get(doc.clientID), [name]: value });
          for (const listener of listeners) listener();
        },
        on: (_, listener) => void listeners.add(listener),
        off: (_, listener) => void listeners.delete(listener),
      },
    };
  });
  const meet = () => {
    for (const { doc } of places)
      for (const { doc: other } of places)
        if (doc !== other) Y.applyUpdate(other, Y.encodeStateAsUpdate(doc), places);
  };
  for (const { doc } of places)
    doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === places || !isOnline) return;
      for (const { doc: other } of places) if (other !== doc) Y.applyUpdate(other, update, places);
    });

  return {
    places,
    leave: () => {
      isOnline = false;
    },
    comeBack: () => {
      isOnline = true;
      meet();
    },
  };
};
