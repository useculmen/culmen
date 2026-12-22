import { For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/description-list";

type DescriptionListSpecProps = SpecProps<typeof spec>;

export type DescriptionListLayout = NonNullable<DescriptionListSpecProps["layout"]>;

export interface DescriptionListRootProps
  extends
    DescriptionListSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDListElement>, keyof DescriptionListSpecProps> {}

export interface DescriptionListItemProps extends JSX.HTMLAttributes<HTMLDivElement> {
  term: JSX.Element;
}

function Root(props: DescriptionListRootProps) {
  const merged = merge({ layout: "rows", divided: false } as const, props);
  const rest = omit(merged, "layout", "divided", "class");
  return (
    <dl
      {...rest}
      class={["culmen-description-list", merged.class]}
      data-layout={merged.layout}
      data-divided={merged.divided ? "" : undefined}
    />
  );
}

function Item(props: DescriptionListItemProps) {
  const rest = omit(props, "term", "class", "children");
  return (
    <div {...rest} class={["culmen-description-list__item", props.class]}>
      <dt class="culmen-description-list__term">{props.term}</dt>
      <dd class="culmen-description-list__details">{props.children}</dd>
    </div>
  );
}

export interface DescriptionListEntry {
  term: JSX.Element;
  details: JSX.Element;
}

export interface DescriptionListProps extends Omit<DescriptionListRootProps, "children"> {
  items: readonly DescriptionListEntry[];
}

function WholeDescriptionList(props: DescriptionListProps) {
  const rest = omit(props, "items");
  return (
    <Root {...rest}>
      <For each={props.items} keyed={false}>
        {(item) => <Item term={item().term}>{item().details}</Item>}
      </For>
    </Root>
  );
}

export const DescriptionList = Object.assign(WholeDescriptionList, { Root, Item });
