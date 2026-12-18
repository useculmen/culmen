import "@culmen/css/hover-card.css";
import { describeHoverCard } from "@culmen/conformance/hover-card";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { HoverCard } from "./hover-card.tsx";

describeHoverCard((props, container) => {
  const dispose = render(
    () => (
      <HoverCard.Root defaultOpen={props.defaultOpen ?? false} delay={100} closeDelay={100}>
        <HoverCard.Trigger href="#ada">@ada</HoverCard.Trigger>
        <HoverCard.Content
          side={props.side ?? "bottom"}
          align={props.align ?? "center"}
          class={props.class ?? ""}
        >
          {props.children}
        </HoverCard.Content>
      </HoverCard.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
