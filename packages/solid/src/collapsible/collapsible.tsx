import type { ComponentProps } from "solid-js";
import { createContext, createMemo, omit, useContext } from "solid-js";
import {
  Collapsible as UiCollapsible,
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
} from "@ui-sdk/solid/collapsible";
import { watchInvalid } from "@culmen/core/controls";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type CollapsibleRootProps = Classed<ComponentProps<typeof UiCollapsible>>;
export type CollapsibleTriggerProps = Classed<ComponentProps<typeof UiCollapsibleTrigger>>;
export type CollapsiblePanelProps = Classed<ComponentProps<typeof UiCollapsiblePanel>>;

const DisabledContext = createContext<() => boolean>(() => false);

function Root(props: CollapsibleRootProps) {
  const rest = omit(attributeChanges(props, "onOpenChange"), "class");
  const isDisabled = createMemo(() => Boolean(props.disabled));
  return (
    <DisabledContext value={isDisabled}>
      <UiCollapsible {...rest} class={["culmen-collapsible", props.class]} />
    </DisabledContext>
  );
}

function Trigger(props: CollapsibleTriggerProps) {
  const rest = omit(props, "class");
  return <UiCollapsibleTrigger {...rest} class={["culmen-collapsible__trigger", props.class]} />;
}

function Panel(props: CollapsiblePanelProps) {
  const rest = omit(props, "class", "ref");
  const isDisabled = useContext(DisabledContext);
  return (
    <UiCollapsiblePanel
      hiddenUntilFound={!isDisabled()}
      {...rest}
      ref={[watchInvalid, props.ref]}
      class={["culmen-collapsible__panel", props.class]}
    />
  );
}

export const Collapsible = { Root, Trigger, Panel };
