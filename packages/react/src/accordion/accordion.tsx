"use client";

import { attributeChange } from "@culmen/core";
import { openForInvalid } from "@culmen/core/controls";
import {
  Accordion as AccordionRoot,
  AccordionHeader as AccordionHeaderPart,
  AccordionItem as AccordionItemPart,
  AccordionPanel as AccordionPanelPart,
  AccordionTrigger as AccordionTriggerPart,
} from "@ui-sdk/react/accordion";
import { createContext, useContext } from "react";
import { classes } from "../classes.ts";
import type {
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionPanelProps,
  AccordionProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from "./types.ts";

const DisabledContext = createContext(false);

export function Root({ className, onValueChange, ...rest }: AccordionRootProps) {
  return (
    <DisabledContext value={Boolean(rest.disabled)}>
      <AccordionRoot
        hiddenUntilFound
        {...rest}
        onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
        className={classes("culmen-accordion", className)}
      />
    </DisabledContext>
  );
}

export function Item({ className, ...rest }: AccordionItemProps) {
  const isRootDisabled = useContext(DisabledContext);
  return (
    <DisabledContext value={isRootDisabled || Boolean(rest.disabled)}>
      <AccordionItemPart {...rest} className={classes("culmen-accordion__item", className)} />
    </DisabledContext>
  );
}

export function Header({ className, ...rest }: AccordionHeaderProps) {
  return (
    <AccordionHeaderPart {...rest} className={classes("culmen-accordion__header", className)} />
  );
}

export function Trigger({ className, ...rest }: AccordionTriggerProps) {
  return (
    <AccordionTriggerPart {...rest} className={classes("culmen-accordion__trigger", className)} />
  );
}

export function Panel({ className, onInvalidCapture, ...rest }: AccordionPanelProps) {
  const isDisabled = useContext(DisabledContext);
  return (
    <AccordionPanelPart
      {...(isDisabled ? { hiddenUntilFound: false } : {})}
      render={(panel, state) => (
        <div
          {...panel}
          {...(state.open ? {} : { role: undefined, "aria-labelledby": undefined })}
        />
      )}
      {...rest}
      onInvalidCapture={(event) => {
        openForInvalid(event.currentTarget);
        onInvalidCapture?.(event);
      }}
      className={classes("culmen-accordion__panel", className)}
    />
  );
}

export function WholeAccordion({ items, ...rest }: AccordionProps) {
  return (
    <Root {...rest}>
      {items.map(({ value, label, content, disabled = false }) => (
        <Item key={value} value={value} disabled={disabled}>
          <Header>
            <Trigger>{label}</Trigger>
          </Header>
          <Panel>{content}</Panel>
        </Item>
      ))}
    </Root>
  );
}
