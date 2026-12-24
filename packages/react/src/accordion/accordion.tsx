"use client";

import { attributeChange } from "@culmen/core";
import {
  Accordion as AccordionRoot,
  AccordionHeader as AccordionHeaderPart,
  AccordionItem as AccordionItemPart,
  AccordionPanel as AccordionPanelPart,
  AccordionTrigger as AccordionTriggerPart,
} from "@ui-sdk/react/accordion";
import { classes } from "../classes.ts";
import type {
  AccordionHeaderProps,
  AccordionItemProps,
  AccordionPanelProps,
  AccordionProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from "./types.ts";

export function Root({ className, onValueChange, ...rest }: AccordionRootProps) {
  return (
    <AccordionRoot
      {...rest}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      className={classes("culmen-accordion", className)}
    />
  );
}

export function Item({ className, ...rest }: AccordionItemProps) {
  return <AccordionItemPart {...rest} className={classes("culmen-accordion__item", className)} />;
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

export function Panel({ className, ...rest }: AccordionPanelProps) {
  return <AccordionPanelPart {...rest} className={classes("culmen-accordion__panel", className)} />;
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
