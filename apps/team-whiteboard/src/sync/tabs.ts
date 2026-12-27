import { browserStorage } from "@culmen/core/url-state";
import {
  applyAwarenessUpdate,
  Awareness,
  encodeAwarenessUpdate,
  removeAwarenessStates,
} from "y-protocols/awareness";
import * as Y from "yjs";
import { sampleUpdate } from "../board/sample.ts";
import type { Connect } from "./connection.ts";

interface Told {
  isNew?: boolean;
  update?: Uint8Array;
  people?: Uint8Array;
}

const key = "team-whiteboard";
const saveAfter = 300;

const readSaved = () => {
  const saved = browserStorage(key).read();
  if (saved === "") return undefined;
  try {
    return Uint8Array.from(atob(saved), (letter) => letter.charCodeAt(0));
  } catch {
    return undefined;
  }
};

const save = (doc: Y.Doc) => {
  const letters = Array.from(Y.encodeStateAsUpdate(doc), (byte) => String.fromCharCode(byte));
  browserStorage(key).write(btoa(letters.join("")), "replace");
};

const reloadFromCache = ({ persisted }: PageTransitionEvent) => {
  if (persisted) location.reload();
};

export const connectTabs: Connect = (doc) => {
  const channel = new BroadcastChannel(key);
  const awareness = new Awareness(doc);
  const tell = (told: Told) => channel.postMessage(told);
  let saving: ReturnType<typeof setTimeout> | undefined;

  const addSaved = () => {
    const saved = readSaved();
    try {
      if (saved) Y.applyUpdate(doc, saved, channel);
      return saved !== undefined;
    } catch {
      return false;
    }
  };
  const saveNow = () => {
    if (saving === undefined) return;
    addSaved();
    clearTimeout(saving);
    saving = undefined;
    save(doc);
  };

  const sayAll = (isNew: boolean) =>
    tell({
      isNew,
      update: Y.encodeStateAsUpdate(doc),
      people: encodeAwarenessUpdate(awareness, [doc.clientID]),
    });

  const leave = () => {
    saveNow();
    removeAwarenessStates(awareness, [doc.clientID], "local");
  };

  if (!addSaved()) Y.applyUpdate(doc, sampleUpdate(), channel);

  doc.on("update", (update: Uint8Array, origin: unknown) => {
    if (origin !== channel) tell({ update });
    saving ??= setTimeout(saveNow, saveAfter);
  });
  awareness.on("update", (changed: Record<string, number[]>, origin: unknown) => {
    if (origin === channel) return;
    tell({ people: encodeAwarenessUpdate(awareness, Object.values(changed).flat()) });
  });
  channel.addEventListener("message", ({ data }: MessageEvent<Told>) => {
    if (data.update) Y.applyUpdate(doc, data.update, channel);
    if (data.people) applyAwarenessUpdate(awareness, data.people, channel);
    if (data.isNew) sayAll(false);
  });
  globalThis.addEventListener("pagehide", leave);
  globalThis.addEventListener("pageshow", reloadFromCache);
  sayAll(true);

  return {
    awareness,
    destroy: () => {
      leave();
      globalThis.removeEventListener("pagehide", leave);
      globalThis.removeEventListener("pageshow", reloadFromCache);
      awareness.destroy();
      channel.close();
    },
  };
};
