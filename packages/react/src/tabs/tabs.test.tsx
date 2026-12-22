import "@culmen/css/tabs.css";
import { describeTabs, tabsFixture } from "@culmen/conformance/tabs";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Tabs } from "./index.ts";

describe("parts", () => {
  describeTabs(({ class: className, ...props }, container) => {
    const { label, ...rest } = props;
    return mount(
      <Tabs.Root {...rest} className={className}>
        <Tabs.List aria-label={label}>
          {tabsFixture.map((item) => (
            <Tabs.Tab key={item.value} value={item.value} disabled={"disabled" in item}>
              {item.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {tabsFixture.map((item) => (
          <Tabs.Panel key={item.value} value={item.value}>
            {item.panel}
          </Tabs.Panel>
        ))}
      </Tabs.Root>,
      container,
    );
  });
});

describe("whole", () => {
  describeTabs(({ class: className, ...props }, container) => {
    const { label, ...rest } = props;
    return mount(
      <Tabs
        {...rest}
        className={className}
        label={label}
        items={tabsFixture.map((item) => ({
          ...item,
          content: item.panel,
          disabled: "disabled" in item,
        }))}
      />,
      container,
    );
  });
});

test("draws whole tabs from items, and shows the chosen panel", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <Tabs
      label="Seats"
      defaultValue="b"
      items={[
        { value: "a", label: "Inside", content: "Warm" },
        { value: "b", label: "Outside", content: "Sunny" },
      ]}
    />,
    container,
  );
  expect(container.querySelector("[role=tablist]")!.getAttribute("aria-label")).toBe("Seats");
  expect(container.querySelector("[aria-selected=true]")!.textContent).toBe("Outside");
  expect(container.querySelector("[role=tabpanel]:not([hidden])")!.textContent).toBe("Sunny");
  dispose();
  container.remove();
});
