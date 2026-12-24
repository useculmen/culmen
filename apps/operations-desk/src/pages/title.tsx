import { Heading } from "@culmen/solid/heading";
import { createEffect, createMemo } from "solid-js";

let isFirstPage = true;

export function PageTitle(props: { children: string }) {
  let heading!: HTMLHeadingElement;
  const text = createMemo(() => props.children);
  createEffect(text, (title) => {
    document.title = `${title} · Operations desk`;
    const isAsking = document.activeElement?.closest(".assistant");
    if (!isFirstPage && !isAsking) heading.focus();
    isFirstPage = false;
  });
  return (
    <Heading
      ref={(element: HTMLHeadingElement) => (heading = element)}
      level={1}
      size="xl"
      tabindex="-1"
    >
      {text()}
    </Heading>
  );
}
