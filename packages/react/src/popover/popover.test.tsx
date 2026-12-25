import "@culmen/css/button.css";
import "@culmen/css/popover.css";
import { describePopover } from "@culmen/conformance/popover";
import { mount } from "../story-support/mount.tsx";
import { Popover } from "./index.ts";

const own = (id: string | undefined) => (id === undefined ? {} : { id });

describePopover((props, container) =>
  mount(
    <Popover.Root defaultOpen={props.defaultOpen ?? false}>
      <Popover.Trigger variant="outline">Filters</Popover.Trigger>
      <Popover.Content
        side={props.side ?? "bottom"}
        align={props.align ?? "center"}
        className={props.class}
      >
        <Popover.Title {...own(props.titleId)} data-testid="title">
          {props.title}
        </Popover.Title>
        <Popover.Description {...own(props.descriptionId)}>{props.description}</Popover.Description>
        <Popover.Close variant="outline">Done</Popover.Close>
      </Popover.Content>
    </Popover.Root>,
    container,
  ),
);
