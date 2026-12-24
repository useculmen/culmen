import { children, merge, omit, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { isShown } from "../shown.ts";

export type CardPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export interface CardTitleProps extends JSX.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}
export type CardDescriptionProps = JSX.HTMLAttributes<HTMLParagraphElement>;

const part = (name: string) => (props: CardPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

function Title(props: CardTitleProps) {
  const merged = merge({ level: 3 } as const, props);
  const rest = omit(merged, "level", "class");
  return (
    <Dynamic
      {...rest}
      component={`h${merged.level}`}
      class={["culmen-card__title", merged.class]}
    />
  );
}

function Description(props: CardDescriptionProps) {
  const rest = omit(props, "class");
  return <p {...rest} class={["culmen-card__description", props.class]} />;
}

const parts = {
  Root: part("culmen-card"),
  Header: part("culmen-card__header"),
  Title,
  Description,
  Content: part("culmen-card__content"),
  Footer: part("culmen-card__footer"),
};

export interface CardProps extends Omit<CardPartProps, "title"> {
  title?: JSX.Element;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  description?: JSX.Element;
  footer?: JSX.Element;
}

function WholeCard(props: CardProps) {
  const rest = omit(props, "title", "headingLevel", "description", "footer", "children");
  const title = children(() => props.title);
  const description = children(() => props.description);
  const content = children(() => props.children);
  const footer = children(() => props.footer);
  return (
    <parts.Root {...rest}>
      <Show when={isShown(title()) || isShown(description())}>
        <parts.Header>
          <Show when={isShown(title())}>
            <Title level={props.headingLevel ?? 3}>{title()}</Title>
          </Show>
          <Show when={isShown(description())}>
            <Description>{description()}</Description>
          </Show>
        </parts.Header>
      </Show>
      <Show when={isShown(content())}>
        <parts.Content>{content()}</parts.Content>
      </Show>
      <Show when={isShown(footer())}>
        <parts.Footer>{footer()}</parts.Footer>
      </Show>
    </parts.Root>
  );
}

export const Card = Object.assign(WholeCard, parts);
