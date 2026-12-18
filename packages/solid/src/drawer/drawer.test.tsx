import "@culmen/css/button.css";
import "@culmen/css/drawer.css";
import { describeDrawer } from "@culmen/conformance/drawer";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Drawer } from "./drawer.tsx";

describeDrawer((props, container) => {
  const dispose = render(
    () => (
      <Drawer.Root defaultOpen={props.defaultOpen ?? false} side={props.side ?? "right"}>
        <Drawer.Trigger>Filters</Drawer.Trigger>
        <Drawer.Content class={props.class ?? ""}>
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
