import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export type EmptyPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export type EmptyTitleProps = JSX.HTMLAttributes<HTMLHeadingElement>;
export type EmptyDescriptionProps = JSX.HTMLAttributes<HTMLParagraphElement>;

const part = (name: string) => (props: EmptyPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

function Title(props: EmptyTitleProps) {
  const rest = omit(props, "class");
  return <h3 {...rest} class={["culmen-empty__title", props.class]} />;
}

function Description(props: EmptyDescriptionProps) {
  const rest = omit(props, "class");
  return <p {...rest} class={["culmen-empty__description", props.class]} />;
}

export const Empty = {
  Root: part("culmen-empty"),
  Media: part("culmen-empty__media"),
  Title,
  Description,
  Actions: part("culmen-empty__actions"),
};
