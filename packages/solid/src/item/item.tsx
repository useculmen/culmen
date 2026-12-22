import { children, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/item";
import { isShown } from "../shown.ts";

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

const parts = {
  Root,
  Media: part("culmen-item__media"),
  Content: part("culmen-item__content"),
  Title: part("culmen-item__title"),
  Description,
  Actions: part("culmen-item__actions"),
};

export interface ItemProps extends Omit<ItemRootProps, "title" | "children"> {
  title: JSX.Element;
  description?: JSX.Element;
  media?: JSX.Element;
  actions?: JSX.Element;
}

function WholeItem(props: ItemProps) {
  const rest = omit(props, "title", "description", "media", "actions");
  const description = children(() => props.description);
  const media = children(() => props.media);
  const actions = children(() => props.actions);
  return (
    <Root {...rest}>
      <Show when={isShown(media())}>
        <parts.Media>{media()}</parts.Media>
      </Show>
      <parts.Content>
        <parts.Title>{props.title}</parts.Title>
        <Show when={isShown(description())}>
          <Description>{description()}</Description>
        </Show>
      </parts.Content>
      <Show when={isShown(actions())}>
        <parts.Actions>{actions()}</parts.Actions>
      </Show>
    </Root>
  );
}

export const Item = Object.assign(WholeItem, parts);
