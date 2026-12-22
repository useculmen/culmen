import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import {
  Accordion as UiAccordion,
  AccordionHeader as UiAccordionHeader,
  AccordionItem as UiAccordionItem,
  AccordionPanel as UiAccordionPanel,
  AccordionTrigger as UiAccordionTrigger,
} from "@ui-sdk/solid/accordion";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type AccordionRootProps = Classed<ComponentProps<typeof UiAccordion>>;
export type AccordionItemProps = Classed<ComponentProps<typeof UiAccordionItem>>;
export type AccordionHeaderProps = Classed<ComponentProps<typeof UiAccordionHeader>>;
export type AccordionTriggerProps = Classed<ComponentProps<typeof UiAccordionTrigger>>;
export type AccordionPanelProps = Classed<ComponentProps<typeof UiAccordionPanel>>;

function Root(props: AccordionRootProps) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class");
  return <UiAccordion {...rest} class={["culmen-accordion", props.class]} />;
}

function Item(props: AccordionItemProps) {
  const rest = omit(props, "class");
  return <UiAccordionItem {...rest} class={["culmen-accordion__item", props.class]} />;
}

function Header(props: AccordionHeaderProps) {
  const rest = omit(props, "class");
  return <UiAccordionHeader {...rest} class={["culmen-accordion__header", props.class]} />;
}

function Trigger(props: AccordionTriggerProps) {
  const rest = omit(props, "class");
  return <UiAccordionTrigger {...rest} class={["culmen-accordion__trigger", props.class]} />;
}

function Panel(props: AccordionPanelProps) {
  const rest = omit(props, "class");
  return <UiAccordionPanel {...rest} class={["culmen-accordion__panel", props.class]} />;
}

export const Accordion = { Root, Item, Header, Trigger, Panel };
