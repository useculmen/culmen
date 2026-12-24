import type { Resizable, ResizableHandle, ResizablePanel } from "@ui-sdk/react/resizable";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type ResizableRootProps = Classed<ComponentProps<typeof Resizable>>;
export type ResizablePanelProps = Classed<ComponentProps<typeof ResizablePanel>>;
export type ResizableHandleProps = Classed<ComponentProps<typeof ResizableHandle>>;
