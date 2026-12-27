import type { Awareness } from "y-protocols/awareness";
import type * as Y from "yjs";

export interface BoardConnection {
  awareness: Awareness;
  destroy: () => void;
}

export type Connect = (doc: Y.Doc) => BoardConnection;
