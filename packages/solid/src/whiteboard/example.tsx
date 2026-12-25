import "@culmen/css/whiteboard.css";
import { createSignal } from "solid-js";
import { Whiteboard, type WhiteboardContent, type WhiteboardItem } from "./whiteboard.tsx";

const saved: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "first",
      kind: "note",
      order: "a0",
      x: 0,
      y: 0,
      width: 192,
      height: 192,
      text: "Ask the beta group first",
      color: "yellow",
    },
  ],
};

export function Example() {
  const [board, setBoard] = createSignal(saved);
  return <Whiteboard aria-label="Launch ideas" board={board()} onBoardChange={setBoard} />;
}
