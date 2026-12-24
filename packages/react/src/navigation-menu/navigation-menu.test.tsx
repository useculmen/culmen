import "@culmen/css/navigation-menu.css";
import { describeNavigationMenu, navigationMenuFixture } from "@culmen/conformance/navigation-menu";
import { StrictMode, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { NavigationMenu, type NavigationMenuRootProps } from "./index.ts";

const { section, links, label } = navigationMenuFixture;

const Menu = (props: NavigationMenuRootProps) => (
  <NavigationMenu.Root {...props} aria-label={label}>
    <NavigationMenu.List>
      <NavigationMenu.Item value={section.value}>
        <NavigationMenu.Trigger>{section.label}</NavigationMenu.Trigger>
        <NavigationMenu.Content>
          {section.links.map((link) => (
            <NavigationMenu.Link key={link.href} href={link.href}>
              {link.label}
              <NavigationMenu.Description>{link.description}</NavigationMenu.Description>
            </NavigationMenu.Link>
          ))}
        </NavigationMenu.Content>
      </NavigationMenu.Item>
      {links.map((link) => (
        <NavigationMenu.Item key={link.href}>
          <NavigationMenu.Link href={link.href} current={link.current}>
            {link.label}
          </NavigationMenu.Link>
        </NavigationMenu.Item>
      ))}
    </NavigationMenu.List>
  </NavigationMenu.Root>
);

describeNavigationMenu(({ class: className, ...props }, container) =>
  mount(<Menu {...props} className={className} />, container),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const trigger = () => page.getByRole("button", { name: section.label });
const panel = () => document.querySelector(".culmen-navigation-menu__content");

const Kept = ({ change }: { change: () => void }) => {
  const [value, setValue] = useState<string | null>(null);
  return (
    <>
      <Menu value={value} onValueChange={change} />
      <button onClick={() => setValue(section.value)}>Show products</button>
    </>
  );
};

test("opens and closes in StrictMode, also before the first press", async () => {
  disposers.push(
    mount(
      <StrictMode>
        <Menu defaultValue={section.value} />
      </StrictMode>,
      document.body,
    ),
  );
  await expect.poll(panel).not.toBeNull();
  await userEvent.click(trigger());
  await expect.poll(panel).toBeNull();
  await userEvent.click(trigger());
  await expect.poll(panel).not.toBeNull();
});

test("stays shut while the app keeps its value, and opens when the app says so", async () => {
  const change = vi.fn();
  disposers.push(mount(<Kept change={change} />, document.body));
  await userEvent.click(trigger());
  expect(change).toHaveBeenCalled();
  await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
  expect(panel()).toBeNull();
  await userEvent.click(page.getByRole("button", { name: "Show products" }));
  await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
});
