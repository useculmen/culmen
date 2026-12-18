import "@culmen/css/button.css";
import "@culmen/css/menu.css";
import { describeMenu, items } from "@culmen/conformance/menu";
import { render } from "@solidjs/web";
import { flush, Show } from "solid-js";
import { Menu } from "./menu.tsx";

describeMenu((props, container) => {
  const dispose = render(
    () => (
      <Menu.Root
        defaultOpen={props.defaultOpen ?? false}
        onAction={(value) => props.onAction?.(value)}
      >
        <Show
          when={props.context}
          fallback={<Menu.Trigger variant="outline">Actions</Menu.Trigger>}
        >
          <Menu.ContextTrigger style={{ "inline-size": "20rem", "block-size": "8rem" }}>
            <button type="button">Project</button>
          </Menu.ContextTrigger>
        </Show>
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
          <Menu.CheckboxItem
            value="hidden"
            defaultChecked
            onCheckedChange={(checked) => props.onCheckedChange?.(checked)}
          >
            {items[2]}
          </Menu.CheckboxItem>
          <Menu.RadioGroup
            defaultValue="name"
            onValueChange={(value) => props.onValueChange?.(value)}
          >
            <Menu.RadioItem value="name">{items[3]}</Menu.RadioItem>
            <Menu.RadioItem value="date">{items[4]}</Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.Separator />
          <Menu.Item value="delete" destructive>
            {items[5]}
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
