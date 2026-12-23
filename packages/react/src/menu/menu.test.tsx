import "@culmen/css/button.css";
import "@culmen/css/menu.css";
import { describeMenu, items, subItems } from "@culmen/conformance/menu";
import { afterEach, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Menu } from "./index.ts";

describeMenu((props, container) =>
  mount(
    <Menu.Root
      defaultOpen={props.defaultOpen ?? false}
      onAction={(value) => props.onAction?.(value)}
    >
      {props.context ? (
        <Menu.ContextTrigger style={{ inlineSize: "20rem", blockSize: "8rem" }}>
          <button type="button">Project</button>
        </Menu.ContextTrigger>
      ) : (
        <Menu.Trigger variant="outline">Actions</Menu.Trigger>
      )}
      <Menu.Content
        side={props.side ?? "bottom"}
        align={props.align ?? "start"}
        className={props.class}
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
        <Menu.Sub>
          <Menu.SubTrigger>{items[5]}</Menu.SubTrigger>
          <Menu.SubContent>
            <Menu.Item value="inbox">{subItems[0]}</Menu.Item>
            <Menu.Item value="archive">{subItems[1]}</Menu.Item>
          </Menu.SubContent>
        </Menu.Sub>
        <Menu.Item value="delete" destructive>
          {items[6]}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const labelStart = (item: Element) => {
  const range = document.createRange();
  range.selectNodeContents([...item.childNodes].findLast((node) => node.textContent !== "")!);
  return range.getBoundingClientRect().left;
};

test("leads an item and a submenu trigger with a decorative icon and lines up the labels", () => {
  dispose = mount(
    <Menu.Root defaultOpen>
      <Menu.Trigger>Actions</Menu.Trigger>
      <Menu.Content>
        <Menu.Group>
          <Menu.Item value="rename" icon="edit">
            Rename
          </Menu.Item>
          <Menu.Item value="duplicate">Duplicate</Menu.Item>
        </Menu.Group>
        <Menu.CheckboxItem value="hidden">Show hidden files</Menu.CheckboxItem>
        <Menu.Sub>
          <Menu.SubTrigger icon="folder">Move to</Menu.SubTrigger>
          <Menu.SubContent>
            <Menu.Item value="inbox">Inbox</Menu.Item>
          </Menu.SubContent>
        </Menu.Sub>
      </Menu.Content>
    </Menu.Root>,
    document.body,
  );
  const drawn = [...document.querySelectorAll(".culmen-menu__item")];
  expect(drawn.map((item) => item.textContent)).toEqual([
    "Rename",
    "Duplicate",
    "Show hidden files",
    "Move to",
  ]);
  expect(
    drawn.map((item) => item.querySelector(".culmen-menu__icon")?.getAttribute("aria-hidden")),
  ).toEqual(["true", undefined, undefined, "true"]);
  for (const presentation of ["popover", "sheet"]) {
    document.querySelector<HTMLElement>(".culmen-menu")!.dataset.presentation = presentation;
    for (const item of drawn) expect(labelStart(item)).toBeCloseTo(labelStart(drawn[0]!), 0);
  }
});
