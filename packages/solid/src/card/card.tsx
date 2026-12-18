import { omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export type CardPartProps = JSX.HTMLAttributes<HTMLDivElement>;
export type CardTitleProps = JSX.HTMLAttributes<HTMLHeadingElement>;
export type CardDescriptionProps = JSX.HTMLAttributes<HTMLParagraphElement>;

const part = (name: string) => (props: CardPartProps) => {
  const rest = omit(props, "class");
  return <div {...rest} class={[name, props.class]} />;
};

function Title(props: CardTitleProps) {
  const rest = omit(props, "class");
  return <h3 {...rest} class={["culmen-card__title", props.class]} />;
}

function Description(props: CardDescriptionProps) {
  const rest = omit(props, "class");
  return <p {...rest} class={["culmen-card__description", props.class]} />;
}

export const Card = {
  Root: part("culmen-card"),
  Header: part("culmen-card__header"),
  Title,
  Description,
  Content: part("culmen-card__content"),
  Footer: part("culmen-card__footer"),
};
