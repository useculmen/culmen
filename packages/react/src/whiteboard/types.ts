import type { ChangeDetails, SpecProps } from "@culmen/core";
import type {
  WhiteboardArrows,
  WhiteboardColor,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardCustom,
  WhiteboardCustomKind,
  WhiteboardEnd,
  WhiteboardForm,
  WhiteboardFrame,
  WhiteboardImage,
  WhiteboardItem,
  WhiteboardLine,
  WhiteboardNote,
  WhiteboardPerson,
  WhiteboardPoint,
  WhiteboardShape,
  WhiteboardStroke,
  WhiteboardText,
  WhiteboardTool,
} from "@culmen/core/engines/whiteboard";
import type {
  WhiteboardChangeDetails,
  WhiteboardView,
} from "@culmen/core/engines/whiteboard-primitive";
import type spec from "@culmen/core/specs/whiteboard";
import type { IconSource } from "@culmen/icons";
import type { ComponentProps, ReactNode } from "react";

export type {
  WhiteboardArrows,
  WhiteboardChangeDetails,
  WhiteboardColor,
  WhiteboardConnector,
  WhiteboardContent,
  WhiteboardCustom,
  WhiteboardEnd,
  WhiteboardForm,
  WhiteboardFrame,
  WhiteboardImage,
  WhiteboardItem,
  WhiteboardLine,
  WhiteboardNote,
  WhiteboardPerson,
  WhiteboardPoint,
  WhiteboardShape,
  WhiteboardStroke,
  WhiteboardText,
  WhiteboardTool,
  WhiteboardView,
};

export interface WhiteboardKind extends WhiteboardCustomKind {
  icon?: IconSource;
  component(props: { item: WhiteboardCustom }): ReactNode;
}

type WhiteboardSpecProps = SpecProps<typeof spec>;

export interface WhiteboardProps
  extends WhiteboardSpecProps, Omit<ComponentProps<"div">, "children" | keyof WhiteboardSpecProps> {
  kinds?: readonly WhiteboardKind[] | undefined;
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
  resolveImage?: ((src: string) => string | null) | undefined;
  uploadImage?: ((file: File) => Promise<string>) | undefined;
  people?: readonly WhiteboardPerson[] | undefined;
  onPointerChange?: ((pointer: WhiteboardPoint | null) => void) | undefined;
}
