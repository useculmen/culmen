"use client";

import { attributeChange } from "@culmen/core";
import { openForInvalid } from "@culmen/core/controls";
import {
  Collapsible as CollapsibleRoot,
  CollapsiblePanel as CollapsiblePanelPart,
  CollapsibleTrigger as CollapsibleTriggerPart,
} from "@ui-sdk/react/collapsible";
import { createContext, useContext } from "react";
import { classes } from "../classes.ts";
import type {
  CollapsiblePanelProps,
  CollapsibleRootProps,
  CollapsibleTriggerProps,
} from "./types.ts";

const DisabledContext = createContext(false);

export function Root({ className, onOpenChange, ...rest }: CollapsibleRootProps) {
  return (
    <DisabledContext value={Boolean(rest.disabled)}>
      <CollapsibleRoot
        {...rest}
        onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
        className={classes("culmen-collapsible", className)}
      />
    </DisabledContext>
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

export function Panel({ className, onInvalidCapture, ...rest }: CollapsiblePanelProps) {
  const isDisabled = useContext(DisabledContext);
  return (
    <CollapsiblePanelPart
      hiddenUntilFound={!isDisabled}
      {...rest}
      onInvalidCapture={(event) => {
        openForInvalid(event.currentTarget);
        onInvalidCapture?.(event);
      }}
      className={classes("culmen-collapsible__panel", className)}
    />
  );
}
