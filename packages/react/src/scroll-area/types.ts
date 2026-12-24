import type {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type ScrollAreaRootProps = Classed<ComponentProps<typeof ScrollArea>>;
export type ScrollAreaViewportProps = Classed<ComponentProps<typeof ScrollAreaViewport>>;
export type ScrollAreaContentProps = Classed<ComponentProps<typeof ScrollAreaContent>>;
export type ScrollAreaScrollbarProps = Classed<
  Omit<ComponentProps<typeof ScrollAreaScrollbar>, "children">
>;
