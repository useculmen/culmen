import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import { describeDrawer } from "@culmen/conformance/drawer";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Drawer } from "./drawer.tsx";

describeDrawer((props, container) => {
  const dispose = render(
    () => (
      <Drawer.Root
        defaultOpen={props.defaultOpen ?? false}
        side={props.side ?? "right"}
        {...(props.snapPoints && { snapPoints: props.snapPoints })}
        onSnapPointChange={(point) => props.onSnapPointChange?.(point)}
      >
        <Drawer.Trigger>Filters</Drawer.Trigger>
        <Drawer.Content
          class={props.class ?? ""}
          {...(props.snapPoints && { style: { "block-size": "80%" } })}
        >
          {props.snapPoints && <Drawer.Handle />}
          <Drawer.Title>{props.title}</Drawer.Title>
          <Drawer.Description>{props.description}</Drawer.Description>
          <Drawer.Close variant="outline">Close</Drawer.Close>
        </Drawer.Content>
      </Drawer.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
