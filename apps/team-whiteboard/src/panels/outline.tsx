import "@culmen/css/tree.css";
import { translateGroup, whiteboardMessages } from "@culmen/core";
import { whiteboardOutline } from "@culmen/core/engines/whiteboard";
import { Tree } from "@culmen/solid/tree";
import { createMemo } from "solid-js";
import type { Board } from "../sync/board-doc.ts";

const t = translateGroup(whiteboardMessages);

export function Outline(props: {
  board: Board;
  selection: readonly string[];
  open: readonly string[];
  onOpenChange: (open: string[]) => void;
  onChoose: (ids: string[]) => void;
}) {
  const items = createMemo(() =>
    whiteboardOutline(props.board, {
      t,
      open: props.open,
      keep: [...props.selection, ...props.open],
    }),
  );
  return (
    <Tree.Root
      aria-label="Outline"
      mode="multiple"
      items={items()}
      expanded={[...props.open]}
      onExpandedChange={props.onOpenChange}
      value={[...props.selection]}
      onValueChange={(ids: string[], { event }: { event?: Event | undefined }) => {
        const isPlainPress =
          event instanceof MouseEvent && !event.ctrlKey && !event.metaKey && !event.shiftKey;
        const pressed =
          ids.find((id) => !props.selection.includes(id)) ??
          props.selection.find((id) => !ids.includes(id));
        props.onChoose(isPlainPress && pressed !== undefined ? [pressed] : ids);
      }}
    />
  );
}
