import "@culmen/css/drawer.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/tooltip.css";
import { describeSidebar, sidebarFixture } from "@culmen/conformance/sidebar";
import { render } from "@solidjs/web";
import { flush, For, omit, Show } from "solid-js";
import { Sidebar } from "./sidebar.tsx";

describeSidebar((props, container) => {
  const rest = omit(props, "defaultOpen", "onOpenChange", "class");
  const dispose = render(
    () => (
      <Sidebar.Provider
        {...(props.class ? { class: props.class } : {})}
        {...(props.defaultOpen === undefined ? {} : { defaultOpen: props.defaultOpen })}
        {...(props.onOpenChange ? { onOpenChange: props.onOpenChange } : {})}
      >
        <Sidebar.Root {...rest}>
          <Sidebar.Header />
          <Sidebar.Content>
            <Sidebar.Group label={sidebarFixture.group}>
              <Sidebar.Menu>
                <For each={sidebarFixture.items}>
                  {(item) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        href={item.href}
                        current={"current" in item}
                        icon=""
                        {...("badge" in item ? { badge: item.badge } : {})}
                      >
                        {item.label}
                      </Sidebar.MenuLink>
                      <Show when={"sub" in item && item.sub}>
                        {(sub) => (
                          <Sidebar.SubMenu>
                            <For each={sub()}>
                              {(child) => (
                                <Sidebar.MenuItem>
                                  <Sidebar.MenuLink href={child.href}>
                                    {child.label}
                                  </Sidebar.MenuLink>
                                </Sidebar.MenuItem>
                              )}
                            </For>
                          </Sidebar.SubMenu>
                        )}
                      </Show>
                    </Sidebar.MenuItem>
                  )}
                </For>
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Footer />
        </Sidebar.Root>
        <Sidebar.Inset>
          <Sidebar.Trigger label={sidebarFixture.trigger} />
        </Sidebar.Inset>
      </Sidebar.Provider>
    ),
    container,
  );
  flush();
  return dispose;
});
