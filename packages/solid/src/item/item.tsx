import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/item";

type ItemSpecProps = SpecProps<typeof spec>;

export type ItemVariant = NonNullable<ItemSpecProps["variant"]>;

export interface ItemRootProps
  extends ItemSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ItemSpecProps> {}

export type ItemPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export type ItemDescriptionProps = JSX.HTMLAttributes<HTMLParagraphElement>;

function Root(props: ItemRootProps) {
  const merged = merge({ variant: "plain" } as const, props);
  const rest = omit(merged, "variant", "class");
  return <div {...rest} class={["culmen-item", merged.class]} data-variant={merged.variant} />;
}

const part = (name: string) => (props: ItemPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

function Description(props: ItemDescriptionProps) {
  const rest = omit(props, "class");
  return <p {...rest} class={["culmen-item__description", props.class]} />;
}

export const Item = {
  Root,
  Media: part("culmen-item__media"),
  Content: part("culmen-item__content"),
  Title: part("culmen-item__title"),
  Description,
  Actions: part("culmen-item__actions"),
};
