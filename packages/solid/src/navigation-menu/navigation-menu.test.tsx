import "@culmen/css/navigation-menu.css";
import { describeNavigationMenu, navigationMenuFixture } from "@culmen/conformance/navigation-menu";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { NavigationMenu } from "./navigation-menu.tsx";

describeNavigationMenu((props, container) => {
  const { section, links, label } = navigationMenuFixture;
  const dispose = render(
    () => (
      <NavigationMenu.Root {...props} aria-label={label}>
        <NavigationMenu.List>
          <NavigationMenu.Item value={section.value}>
            <NavigationMenu.Trigger>{section.label}</NavigationMenu.Trigger>
            <NavigationMenu.Content>
              <For each={section.links}>
                {(link) => (
                  <NavigationMenu.Link href={link.href}>
                    {link.label}
                    <NavigationMenu.Description>{link.description}</NavigationMenu.Description>
                  </NavigationMenu.Link>
                )}
              </For>
            </NavigationMenu.Content>
          </NavigationMenu.Item>
          <For each={links}>
            {(link) => (
              <NavigationMenu.Item>
                <NavigationMenu.Link href={link.href} current={link.current}>
                  {link.label}
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            )}
          </For>
        </NavigationMenu.List>
      </NavigationMenu.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
