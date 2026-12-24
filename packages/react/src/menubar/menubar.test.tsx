import "@culmen/css/menu.css";
import "@culmen/css/menubar.css";
import { describeMenubar, menubarFixture } from "@culmen/conformance/menubar";
import { StrictMode } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { Menubar, type MenubarRootProps } from "./index.ts";

const Editor = (props: MenubarRootProps) => (
  <Menubar.Root {...props} aria-label={menubarFixture.label}>
    {menubarFixture.menus.map((menu) => (
      <Menubar.Menu key={menu.label}>
        <Menubar.Trigger>{menu.label}</Menubar.Trigger>
        <Menubar.Content>
          {menu.items.map((item) => (
            <Menubar.Item key={item}>{item}</Menubar.Item>
          ))}
        </Menubar.Content>
      </Menubar.Menu>
    ))}
  </Menubar.Root>
);

describeMenubar(({ class: className, ...props }, container) =>
  mount(<Editor {...props} className={className} />, container),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const items = () =>
  [...document.querySelectorAll('[role="menuitem"].culmen-menu__item')].map(
    (item) => item.textContent,
  );

const trigger = (name: string) => page.getByRole("menuitem", { name, exact: true });

test("opens, moves between menus and closes in StrictMode", async () => {
  disposers.push(
    mount(
      <StrictMode>
        <Editor />
      </StrictMode>,
      document.body,
    ),
  );
  const [file, edit] = menubarFixture.menus;
  await userEvent.click(trigger(file.label));
  await expect.poll(items).toEqual(file.items);
  await userEvent.hover(trigger(edit.label));
  await expect.poll(items).toEqual(edit.items);
  await userEvent.keyboard("{Escape}");
  await expect.poll(items).toEqual([]);
  await expect.element(trigger(edit.label)).toHaveFocus();
});
