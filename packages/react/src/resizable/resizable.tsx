"use client";

import { attributeChange, resizableMessages } from "@culmen/core";
import {
  Resizable as UiResizable,
  ResizableHandle as UiResizableHandle,
  ResizablePanel as UiResizablePanel,
} from "@ui-sdk/react/resizable";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { ResizableHandleProps, ResizablePanelProps, ResizableRootProps } from "./types.ts";

export function Root({ className, onLayoutChange, ...rest }: ResizableRootProps) {
  return (
    <UiResizable
      {...rest}
      onLayoutChange={(layout, details) => onLayoutChange?.(layout, attributeChange(details))}
      className={classes("culmen-resizable", className)}
    />
  );
}

export function Panel({ className, ...rest }: ResizablePanelProps) {
  return <UiResizablePanel {...rest} className={classes("culmen-resizable__panel", className)} />;
}

export function Handle({ className, ...rest }: ResizableHandleProps) {
  const { t } = useMessages(resizableMessages);
  return (
    <UiResizableHandle
      aria-label={t("resizable.handle")}
      {...rest}
      className={classes("culmen-resizable__handle", className)}
    />
  );
}
