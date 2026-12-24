import { omit, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { watchScrollBody } from "@culmen/core/controls";

export interface ScrollBodyProps extends JSX.HTMLAttributes<HTMLDivElement> {
  class?: string;
}

export function ScrollBody(props: ScrollBodyProps & { part: string }) {
  let body!: HTMLDivElement;
  const rest = omit(props, "class", "part", "ref");
  onSettled(() => watchScrollBody(body));
  return (
    <div
      {...rest}
      ref={[
        props.ref,
        (element: HTMLDivElement) => {
          body = element;
        },
      ]}
      class={[props.part, props.class]}
    />
  );
}
