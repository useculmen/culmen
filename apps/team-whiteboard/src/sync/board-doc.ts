import { yjsRecords } from "@culmen/core/adapters/yjs";
import type {
  WhiteboardChange,
  WhiteboardContent,
  WhiteboardItem,
} from "@culmen/core/engines/whiteboard";
import type * as Y from "yjs";

export type Board = WhiteboardContent<WhiteboardItem>;

export const openBoard = (doc: Y.Doc) => {
  const items = yjsRecords<WhiteboardItem & { text?: string }>(doc.getMap("objects"), {
    textFields: ["text"],
  });
  let board: Board | undefined;
  return {
    board: (): Board => {
      const objects = items.records();
      return board?.objects === objects ? board : (board = { version: 1, objects });
    },
    write: ({ objects }: WhiteboardChange<WhiteboardItem>) => items.change(objects),
    subscribe: items.subscribe,
    destroy: items.destroy,
  };
};
