"use client";

import { attributeChange } from "@culmen/core";
import {
  Collapsible as CollapsibleRoot,
  CollapsiblePanel as CollapsiblePanelPart,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "@ui-sdk/react/collapsible";
import { classes } from "../classes.ts";
import type {
  CollapsiblePanelProps,
  CollapsibleRootProps,
  CollapsibleTriggerProps,
} from "./types.ts";

export function Root({ className, onOpenChange, ...rest }: CollapsibleRootProps) {
  return (
    <CollapsibleRoot
      {...rest}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
      className={classes("culmen-collapsible", className)}
    />
  );
}

export function Trigger({ className, ...rest }: CollapsibleTriggerProps) {
  return (
    <CollapsibleTriggerPart
      {...rest}
      className={classes("culmen-collapsible__trigger", className)}
    />
  );
}

export function Panel({ className, ...rest }: CollapsiblePanelProps) {
  return (
    <CollapsiblePanelPart {...rest} className={classes("culmen-collapsible__panel", className)} />
  );
}
