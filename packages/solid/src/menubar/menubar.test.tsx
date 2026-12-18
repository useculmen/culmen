import "@culmen/css/menu.css";
import "@culmen/css/menubar.css";
import { describeMenubar, menubarFixture } from "@culmen/conformance/menubar";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Menubar } from "./menubar.tsx";

describeMenubar((props, container) => {
  const dispose = render(
    () => (
      <Menubar.Root {...props} aria-label={menubarFixture.label}>
        <For each={menubarFixture.menus}>
          {(menu) => (
            <Menubar.Menu>
              <Menubar.Trigger>{menu.label}</Menubar.Trigger>
              <Menubar.Content>
                <For each={menu.items}>{(item) => <Menubar.Item>{item}</Menubar.Item>}</For>
              </Menubar.Content>
            </Menubar.Menu>
          )}
        </For>
      </Menubar.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
