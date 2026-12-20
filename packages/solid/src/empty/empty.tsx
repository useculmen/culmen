import { merge, omit } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";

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

export const Empty = {
  Root: part("culmen-empty"),
  Media: part("culmen-empty__media"),
  Title,
  Description,
  Actions: part("culmen-empty__actions"),
};
