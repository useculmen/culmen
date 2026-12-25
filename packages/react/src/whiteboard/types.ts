import type { ChangeDetails, SpecProps } from "@culmen/core";
import type {
  WhiteboardArrows,
  WhiteboardColor,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardEnd,
  WhiteboardForm,
  WhiteboardFrame,
  WhiteboardItem,
  WhiteboardLine,
  WhiteboardNote,
  WhiteboardShape,
  WhiteboardText,
  WhiteboardTool,
} from "@culmen/core/engines/whiteboard";
import type {
  WhiteboardChangeDetails,
  WhiteboardView,
} from "@culmen/core/engines/whiteboard-primitive";
import type spec from "@culmen/core/specs/whiteboard";
import type { ComponentProps } from "react";

export type {
  WhiteboardArrows,
  WhiteboardChangeDetails,
  WhiteboardColor,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardEnd,
  WhiteboardForm,
  WhiteboardFrame,
  WhiteboardItem,
  WhiteboardLine,
  WhiteboardNote,
  WhiteboardShape,
  WhiteboardText,
  WhiteboardTool,
  WhiteboardView,
};

type WhiteboardSpecProps = SpecProps<typeof spec>;

export interface WhiteboardProps
  extends WhiteboardSpecProps, Omit<ComponentProps<"div">, "children" | keyof WhiteboardSpecProps> {
  board?: WhiteboardContent<WhiteboardItem> | undefined;
  defaultBoard?: WhiteboardContent<WhiteboardItem> | undefined;
  onBoardChange?:
    | ((board: WhiteboardContent<WhiteboardItem>, details: WhiteboardChangeDetails) => void)
    | undefined;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: ((selection: string[], details: ChangeDetails) => void) | undefined;
  view?: WhiteboardView | undefined;
  defaultView?: WhiteboardView | undefined;
  onViewChange?: ((view: WhiteboardView, details: ChangeDetails) => void) | undefined;
  tool?: WhiteboardTool | undefined;
  defaultTool?: WhiteboardTool | undefined;
  onToolChange?: ((tool: WhiteboardTool, details: ChangeDetails) => void) | undefined;
}
