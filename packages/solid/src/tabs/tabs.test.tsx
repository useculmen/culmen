import "@culmen/css/tabs.css";
import { describeTabs, tabsFixture } from "@culmen/conformance/tabs";
import { render } from "@solidjs/web";
import { flush, For, omit } from "solid-js";
import { describe, expect, test } from "vitest";
import { Tabs } from "./tabs.tsx";

describe("parts", () => {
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
});

describe("whole", () => {
  describeTabs((props, container) => {
    const rest = omit(props, "label");
    const dispose = render(
      () => (
        <Tabs
          {...rest}
          label={props.label}
          items={tabsFixture.map((item) => ({
            ...item,
            content: item.panel,
            disabled: "disabled" in item,
          }))}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("draws whole tabs from items, and shows the chosen panel", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Tabs
        label="Seats"
        defaultValue="b"
        items={[
          { value: "a", label: "Inside", content: "Warm" },
          { value: "b", label: "Outside", content: "Sunny" },
        ]}
      />
    ),
    container,
  );
  flush();
  expect(container.querySelector("[role=tablist]")!.getAttribute("aria-label")).toBe("Seats");
  expect(container.querySelector("[aria-selected=true]")!.textContent).toBe("Outside");
  expect(container.querySelector("[role=tabpanel]:not([hidden])")!.textContent).toBe("Sunny");
  dispose();
  container.remove();
});
