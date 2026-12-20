import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";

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

export const Card = {
  Root: part("culmen-card"),
  Header: part("culmen-card__header"),
  Title,
  Description,
  Content: part("culmen-card__content"),
  Footer: part("culmen-card__footer"),
};
