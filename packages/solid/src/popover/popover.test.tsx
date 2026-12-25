import "@culmen/css/button.css";
import "@culmen/css/popover.css";
import { describePopover } from "@culmen/conformance/popover";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Popover } from "./popover.tsx";

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describePopover((props, container) => {
  const dispose = render(
    () => (
      <Popover.Root defaultOpen={props.defaultOpen ?? false}>
        <Popover.Trigger variant="outline">Filters</Popover.Trigger>
        <Popover.Content
          side={props.side ?? "bottom"}
          align={props.align ?? "center"}
          class={props.class ?? ""}
        >
          <Popover.Title {...own(props.titleId)} data-testid="title">
            {props.title}
          </Popover.Title>
          <Popover.Description {...own(props.descriptionId)}>
            {props.description}
          </Popover.Description>
          <Popover.Close variant="outline">Done</Popover.Close>
        </Popover.Content>
      </Popover.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
