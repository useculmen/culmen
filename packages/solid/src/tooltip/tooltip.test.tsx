import "@culmen/css/button.css";
import "@culmen/css/tooltip.css";
import { describeTooltip } from "@culmen/conformance/tooltip";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Tooltip } from "./tooltip.tsx";

describeTooltip((props, container) => {
  const dispose = render(
    () => (
      <Tooltip.Root defaultOpen={props.defaultOpen ?? false}>
        <Tooltip.Trigger variant="outline">Save</Tooltip.Trigger>
        <Tooltip.Content
          side={props.side ?? "top"}
          align={props.align ?? "center"}
          class={props.class ?? ""}
        >
          {props.children}
        </Tooltip.Content>
      </Tooltip.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
