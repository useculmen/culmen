import "@culmen/css/button.css";
import "@culmen/css/menu.css";
import { describeMenu, items } from "@culmen/conformance/menu";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Menu } from "./menu.tsx";

describeMenu((props, container) => {
  const dispose = render(
    () => (
      <Menu.Root
        defaultOpen={props.defaultOpen ?? false}
        onAction={(value) => props.onAction?.(value)}
      >
        <Menu.Trigger variant="outline">Actions</Menu.Trigger>
        <Menu.Content
          side={props.side ?? "bottom"}
          align={props.align ?? "start"}
          class={props.class ?? ""}
        >
          <Menu.Item value="rename">{items[0]}</Menu.Item>
          <Menu.Item value="duplicate" disabled>
            {items[1]}
          </Menu.Item>
          <Menu.Separator />
          <Menu.Item value="delete" destructive>
            {items[2]}
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
