import { children, merge, omit, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { isShown } from "../shown.ts";

export type EmptyPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export interface EmptyTitleProps extends JSX.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}
export type EmptyDescriptionProps = JSX.HTMLAttributes<HTMLParagraphElement>;

const part = (name: string) => (props: EmptyPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

function Title(props: EmptyTitleProps) {
  const merged = merge({ level: 3 } as const, props);
  const rest = omit(merged, "level", "class");
  return (
    <Dynamic
      {...rest}
      component={`h${merged.level}`}
      class={["culmen-empty__title", merged.class]}
    />
  );
}

function Description(props: EmptyDescriptionProps) {
  const rest = omit(props, "class");
  return <p {...rest} class={["culmen-empty__description", props.class]} />;
}

const parts = {
  Root: part("culmen-empty"),
  Media: part("culmen-empty__media"),
  Title,
  Description,
  Actions: part("culmen-empty__actions"),
};

export interface EmptyProps extends Omit<EmptyPartProps, "title" | "children"> {
  title: JSX.Element;
  headingLevel?: NonNullable<EmptyTitleProps["level"]>;
  description?: JSX.Element;
  media?: JSX.Element;
  actions?: JSX.Element;
}

function WholeEmpty(props: EmptyProps) {
  const rest = omit(props, "title", "headingLevel", "description", "media", "actions");
  const description = children(() => props.description);
  const media = children(() => props.media);
  const actions = children(() => props.actions);
  return (
    <parts.Root {...rest}>
      <Show when={isShown(media())}>
        <parts.Media>{media()}</parts.Media>
      </Show>
      <Title level={props.headingLevel ?? 3}>{props.title}</Title>
      <Show when={isShown(description())}>
        <Description>{description()}</Description>
      </Show>
      <Show when={isShown(actions())}>
        <parts.Actions>{actions()}</parts.Actions>
      </Show>
    </parts.Root>
  );
}

export const Empty = Object.assign(WholeEmpty, parts);
