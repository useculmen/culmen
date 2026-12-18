import "@culmen/css/tabs.css";
import { describeTabs, tabsFixture } from "@culmen/conformance/tabs";
import { render } from "@solidjs/web";
import { flush, For, omit } from "solid-js";
import { Tabs } from "./tabs.tsx";

describeTabs((props, container) => {
  const rest = omit(props, "label");
  const dispose = render(
    () => (
      <Tabs.Root {...rest}>
        <Tabs.List aria-label={props.label}>
          <For each={tabsFixture}>
            {(item) => (
              <Tabs.Tab value={item.value} disabled={"disabled" in item}>
                {item.label}
              </Tabs.Tab>
            )}
          </For>
        </Tabs.List>
        <For each={tabsFixture}>
          {(item) => <Tabs.Panel value={item.value}>{item.panel}</Tabs.Panel>}
        </For>
      </Tabs.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
