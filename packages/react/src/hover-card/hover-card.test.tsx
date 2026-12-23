import "@culmen/css/hover-card.css";
import { describeHoverCard } from "@culmen/conformance/hover-card";
import { mount } from "../story-support/mount.tsx";
import { HoverCard } from "./index.ts";

describeHoverCard((props, container) =>
  mount(
    <HoverCard.Root defaultOpen={props.defaultOpen ?? false} delay={100} closeDelay={100}>
      <HoverCard.Trigger href="#ada">@ada</HoverCard.Trigger>
      <HoverCard.Content
        side={props.side ?? "bottom"}
        align={props.align ?? "center"}
        className={props.class}
      >
        {props.children}
      </HoverCard.Content>
    </HoverCard.Root>,
    container,
  ),
);
