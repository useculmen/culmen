import "@culmen/css/tabs.css";
import { describeTabs, tabsFixture } from "@culmen/conformance/tabs";
import { useState, type ReactNode } from "react";
import { describe, expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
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

const showIn = (element: ReactNode) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(element, container);
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  return container;
};

test("closes a tab by press or Delete, and keeps focus in the list", async () => {
  const reasons: string[] = [];
  const Files = () => {
    const [files, setFiles] = useState(["one.ts", "two.ts", "three.ts", "four.ts"]);
    return (
      <Tabs
        label="Files"
        items={files.map((file) => ({
          value: file,
          label: file,
          content: file,
          closable: file !== "four.ts",
        }))}
        onItemClose={(value, { reason }) => {
          reasons.push(reason);
          setFiles((all) => all.filter((file) => file !== value));
        }}
      />
    );
  };
  const container = showIn(<Files />);
  const tabs = () => [...container.querySelectorAll<HTMLElement>("[role=tab]")];
  const names = () => tabs().map((tab) => tab.textContent);
  const selected = () => container.querySelector("[aria-selected=true]")!.textContent;
  await userEvent.click(tabs()[1]!.querySelector(".culmen-tabs__close")!);
  expect(names()).toEqual(["one.ts", "three.ts", "four.ts"]);
  expect(selected()).toBe("one.ts");
  tabs()[0]!.focus();
  await userEvent.keyboard("{Delete}");
  expect(names()).toEqual(["three.ts", "four.ts"]);
  expect(document.activeElement).toBe(tabs()[0]);
  expect(selected()).toBe("three.ts");
  await userEvent.keyboard("{End}{Delete}");
  expect(names()).toHaveLength(2);
  expect(reasons).toEqual(["close-press", "delete-key"]);
});

const FileTabs = () => {
  const [files, setFiles] = useState(["one", "two", "three", "four"]);
  return (
    <Tabs.Root defaultValue="three">
      <Tabs.List aria-label="Files">
        {files.map((file) => (
          <Tabs.Tab
            key={file}
            value={file}
            onClose={() => setFiles((all) => all.filter((other) => other !== file))}
          >
            {file}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {files.map((file) => (
        <Tabs.Panel key={file} value={file}>
          {file}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
};

test("selects the tab beside a closed one", async () => {
  const container = showIn(<FileTabs />);
  const selected = () => container.querySelector<HTMLElement>("[aria-selected=true]")!;
  selected().focus();
  await userEvent.keyboard("{Delete}");
  expect(selected().textContent).toBe("four");
  expect(document.activeElement).toBe(selected());
  await userEvent.keyboard("{Delete}");
  expect(selected().textContent).toBe("two");
  expect(document.activeElement).toBe(selected());
});

const focused = () => document.activeElement!.textContent;

const selectedTab = () => document.querySelector("[aria-selected=true]")?.textContent;

test("closes one tab for a held key, and keeps focus when the app removes the tab later", async () => {
  const asked: string[] = [];
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    ["one", "two", "three", "four"],
    (files) => (
      <Tabs
        label="Files"
        activation="manual"
        items={files.map((file) => ({ value: file, label: file, content: file, closable: true }))}
        onItemClose={(value) => {
          asked.push(value);
        }}
      />
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  let files = ["one", "two", "three", "four"];
  const remove = (file: string) => {
    files = files.filter((other) => other !== file);
    set(files);
  };
  container.querySelector<HTMLElement>("[aria-selected=true]")!.focus();
  await userEvent.keyboard("{ArrowRight}{Delete}");
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Delete", repeat: true, bubbles: true, cancelable: true }),
  );
  expect(asked).toEqual(["two"]);
  remove("two");
  await expect.poll(focused).toBe("three");
  await expect.poll(selectedTab).toBe("one");
  await userEvent.keyboard("{ArrowLeft}{Delete}");
  expect(asked).toEqual(["two", "one"]);
  remove("one");
  await expect.poll(focused).toBe("three");
  await expect.poll(selectedTab).toBe("three");
});

const Closing = () => {
  const [files, setFiles] = useState(["one", "two", "three"]);
  return (
    <Tabs
      label="Files"
      activation="manual"
      items={files.map((file) => ({ value: file, label: file, content: file, closable: true }))}
      onItemClose={(value) => setFiles((all) => all.filter((file) => file !== value))}
    />
  );
};

test("moves focus past a closed tab that was not the selected one", async () => {
  const container = showIn(<Closing />);
  container.querySelector<HTMLElement>("[aria-selected=true]")!.focus();
  await userEvent.keyboard("{ArrowRight}{Delete}");
  expect(document.activeElement!.textContent).toBe("three");
  await expect.poll(selectedTab).toBe("one");
});
