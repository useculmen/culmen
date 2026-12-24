import type { ChangeDetails, SpecProps } from "@culmen/core";
import type {
  Flow,
  FlowChangeDetails,
  FlowKind,
  FlowLink,
  FlowNode,
  FlowPort,
} from "@culmen/core/engines/canvas";
import type { FlowView } from "@culmen/core/engines/canvas-primitive";
import type spec from "@culmen/core/specs/flow-canvas";
import type { IconSource } from "@culmen/icons";
import type { ComponentProps, ReactNode } from "react";

export type { Flow, FlowChangeDetails, FlowLink, FlowNode, FlowPort, FlowView };

type FlowCanvasSpecProps = SpecProps<typeof spec>;

export interface FlowCanvasKind extends FlowKind {
  icon?: IconSource;
}

export interface FlowCanvasProps<T extends FlowNode>
  extends FlowCanvasSpecProps, Omit<ComponentProps<"div">, "children" | keyof FlowCanvasSpecProps> {
  kinds: readonly FlowCanvasKind[];
  flow?: Flow<T> | undefined;
  defaultFlow?: Flow<T> | undefined;
  onFlowChange?: ((flow: Flow<T>, details: FlowChangeDetails<T>) => void) | undefined;
  selection?: readonly string[] | undefined;
  defaultSelection?: readonly string[] | undefined;
  onSelectionChange?: ((selection: string[], details: ChangeDetails) => void) | undefined;
  view?: FlowView | undefined;
  defaultView?: FlowView | undefined;
  onViewChange?: ((view: FlowView, details: ChangeDetails) => void) | undefined;
  createNode?: ((node: FlowNode) => T) | undefined;
  children?: ((node: T) => ReactNode) | undefined;
}
