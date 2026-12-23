import "@culmen/css/tabs.css";
import { describeTabs, tabsFixture } from "@culmen/conformance/tabs";
import { render } from "@solidjs/web";
import { createSignal, flush, For, omit } from "solid-js";
import { describe, expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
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

test("closes a tab by press or Delete, keeps focus in the list and scrolls to a tab", async () => {
  const [files, setFiles] = createSignal(["one.ts", "two.ts", "three.ts", "four.ts", "five.ts"]);
  const reasons: string[] = [];
  const container = document.body.appendChild(document.createElement("div"));
  container.style.inlineSize = "16rem";
  const dispose = render(
    () => (
      <Tabs
        label="Files"
        items={files().map((file) => ({
          value: file,
          label: file,
          content: file,
          closable: file !== "five.ts",
        }))}
        onItemClose={(value, { reason }) => {
          reasons.push(reason);
          setFiles((all) => all.filter((file) => file !== value));
        }}
      />
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  const tab = (name: string) =>
    [...container.querySelectorAll<HTMLElement>("[role=tab]")].find(
      (element) => element.textContent === name,
    )!;
  const names = () =>
    [...container.querySelectorAll("[role=tab]")].map((element) => element.textContent);
  const selected = () => container.querySelector("[aria-selected=true]")!.textContent;
  await userEvent.click(tab("two.ts").querySelector(".culmen-tabs__close")!);
  expect(names()).toEqual(["one.ts", "three.ts", "four.ts", "five.ts"]);
  expect(selected()).toBe("one.ts");
  tab("one.ts").focus();
  await userEvent.keyboard("{Delete}");
  expect(names()).toEqual(["three.ts", "four.ts", "five.ts"]);
  expect(document.activeElement).toBe(tab("three.ts"));
  expect(selected()).toBe("three.ts");
  await userEvent.keyboard("{End}{Delete}");
  expect(names()).toHaveLength(3);
  expect(reasons).toEqual(["close-press", "delete-key"]);
  const list = container.querySelector("[role=tablist]")!.getBoundingClientRect();
  await expect
    .poll(() => tab("five.ts").getBoundingClientRect().right)
    .toBeLessThanOrEqual(list.right + 2);
});

test("selects the tab beside a closed one, and calls a given ref", async () => {
  const [files, setFiles] = createSignal(["one", "two", "three", "four"]);
  const elements: string[] = [];
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Tabs.Root defaultValue="three">
        <Tabs.List aria-label="Files">
          <For each={files()}>
            {(file) => (
              <Tabs.Tab
                value={file}
                ref={(element: HTMLElement) => {
                  elements.push(element.tagName);
                }}
                onClose={() => setFiles((all) => all.filter((other) => other !== file))}
              >
                {file}
              </Tabs.Tab>
            )}
          </For>
        </Tabs.List>
        <For each={files()}>{(file) => <Tabs.Panel value={file}>{file}</Tabs.Panel>}</For>
      </Tabs.Root>
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  expect(elements).toEqual(["BUTTON", "BUTTON", "BUTTON", "BUTTON"]);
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
  const [files, setFiles] = createSignal(["one", "two", "three", "four"]);
  const asked: string[] = [];
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Tabs
        label="Files"
        activation="manual"
        items={files().map((file) => ({ value: file, label: file, content: file, closable: true }))}
        onItemClose={(value) => asked.push(value)}
      />
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  const remove = (file: string) => {
    setFiles((all) => all.filter((other) => other !== file));
    flush();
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

test("moves focus past a closed tab that was not the selected one", async () => {
  const [files, setFiles] = createSignal(["one", "two", "three"]);
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Tabs
        label="Files"
        activation="manual"
        items={files().map((file) => ({ value: file, label: file, content: file, closable: true }))}
        onItemClose={(value) => setFiles((all) => all.filter((file) => file !== value))}
      />
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  container.querySelector<HTMLElement>("[aria-selected=true]")!.focus();
  await userEvent.keyboard("{ArrowRight}{Delete}");
  expect(document.activeElement!.textContent).toBe("three");
  await expect.poll(selectedTab).toBe("one");
});
