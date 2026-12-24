"use client";

import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaContent as ScrollAreaContentPart,
  ScrollAreaScrollbar as ScrollAreaScrollbarPart,
  ScrollAreaThumb,
  ScrollAreaViewport as ScrollAreaViewportPart,
} from "@ui-sdk/react/scroll-area";
import { classes } from "../classes.ts";
import type {
  ScrollAreaContentProps,
  ScrollAreaRootProps,
  ScrollAreaScrollbarProps,
  ScrollAreaViewportProps,
} from "./types.ts";

export function Root({ className, ...rest }: ScrollAreaRootProps) {
  return <ScrollAreaRoot {...rest} className={classes("culmen-scroll-area", className)} />;
}

export function Viewport({ className, ...rest }: ScrollAreaViewportProps) {
  return (
    <ScrollAreaViewportPart
      tabIndex={0}
      {...rest}
      className={classes("culmen-scroll-area__viewport", className)}
    />
  );
}

export function Content({ className, ...rest }: ScrollAreaContentProps) {
  return (
    <ScrollAreaContentPart
      {...rest}
      className={classes("culmen-scroll-area__content", className)}
    />
  );
}

export function Scrollbar({ className, ...rest }: ScrollAreaScrollbarProps) {
  return (
    <ScrollAreaScrollbarPart
      {...rest}
      className={classes("culmen-scroll-area__scrollbar", className)}
    >
      <ScrollAreaThumb className="culmen-scroll-area__thumb" />
    </ScrollAreaScrollbarPart>
  );
}
