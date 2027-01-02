import type { ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createContext, createMemo, For, omit, useContext } from "solid-js";
import {
  Accordion as UiAccordion,
  AccordionHeader as UiAccordionHeader,
  AccordionItem as UiAccordionItem,
  AccordionPanel as UiAccordionPanel,
  AccordionTrigger as UiAccordionTrigger,
} from "@ui-sdk/solid/accordion";
import { watchInvalid } from "@culmen/core/controls";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type AccordionRootProps = Classed<ComponentProps<typeof UiAccordion>>;
export type AccordionItemProps = Classed<ComponentProps<typeof UiAccordionItem>>;
export type AccordionHeaderProps = Classed<ComponentProps<typeof UiAccordionHeader>>;
export type AccordionTriggerProps = Classed<ComponentProps<typeof UiAccordionTrigger>>;
export type AccordionPanelProps = Classed<ComponentProps<typeof UiAccordionPanel>>;

const DisabledContext = createContext<() => boolean>(() => false);

function Root(props: AccordionRootProps) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class");
  const isDisabled = createMemo(() => Boolean(props.disabled));
  return (
    <DisabledContext value={isDisabled}>
      <UiAccordion hiddenUntilFound {...rest} class={["culmen-accordion", props.class]} />
    </DisabledContext>
  );
}

function Item(props: AccordionItemProps) {
  const rest = omit(props, "class");
  const isRootDisabled = useContext(DisabledContext);
  const isDisabled = createMemo(() => isRootDisabled() || Boolean(props.disabled));
  return (
    <DisabledContext value={isDisabled}>
      <UiAccordionItem {...rest} class={["culmen-accordion__item", props.class]} />
    </DisabledContext>
  );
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
  const rest = omit(props, "class", "ref");
  const isDisabled = useContext(DisabledContext);
  return (
    <UiAccordionPanel
      {...(isDisabled() ? { hiddenUntilFound: false } : {})}
      render={(panel, state) => (
        <div
          {...panel}
          role={state.open ? panel.role : undefined}
          aria-labelledby={state.open ? panel["aria-labelledby"] : undefined}
        />
      )}
      {...rest}
      ref={[watchInvalid, props.ref]}
      class={["culmen-accordion__panel", props.class]}
    />
  );
}

export interface AccordionSection {
  value: string;
  label: JSX.Element;
  content: JSX.Element;
  disabled?: boolean;
}

export interface AccordionProps extends Omit<AccordionRootProps, "children"> {
  items: readonly AccordionSection[];
}

function WholeAccordion(props: AccordionProps) {
  const rest = omit(props, "items");
  return (
    <Root {...rest}>
      <For each={props.items} keyed={(item) => item.value}>
        {(item) => (
          <Item value={item().value} disabled={item().disabled ?? false}>
            <Header>
              <Trigger>{item().label}</Trigger>
            </Header>
            <Panel>{item().content}</Panel>
          </Item>
        )}
      </For>
    </Root>
  );
}

export const Accordion = Object.assign(WholeAccordion, { Root, Item, Header, Trigger, Panel });
