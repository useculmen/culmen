import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/solid/collapsible";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type CollapsibleRootProps = Classed<ComponentProps<typeof UiCollapsible>>;
export type CollapsibleTriggerProps = Classed<ComponentProps<typeof UiCollapsibleTrigger>>;
export type CollapsiblePanelProps = Classed<ComponentProps<typeof UiCollapsiblePanel>>;

function Root(props: CollapsibleRootProps) {
  const rest = omit(attributeChanges(props, "onOpenChange"), "class");
  return <UiCollapsible {...rest} class={["culmen-collapsible", props.class]} />;
}

function Trigger(props: CollapsibleTriggerProps) {
  const rest = omit(props, "class");
  return <UiCollapsibleTrigger {...rest} class={["culmen-collapsible__trigger", props.class]} />;
}

function Panel(props: CollapsiblePanelProps) {
  const rest = omit(props, "class");
  return <UiCollapsiblePanel {...rest} class={["culmen-collapsible__panel", props.class]} />;
}

export const Collapsible = { Root, Trigger, Panel };
