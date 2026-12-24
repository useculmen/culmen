"use client";

import "@culmen/css/heading.css";
import "@culmen/css/sidebar.css";
import { homeIcon, inboxIcon } from "@culmen/icons";
import { Heading } from "../heading/index.ts";
import { Icon } from "../icon/index.ts";
import { Sidebar } from "./index.ts";

export function Example() {
  return (
    <Sidebar.Provider defaultOpen>
      <Sidebar.Root collapsible="icon">
        <Sidebar.Content>
          <Sidebar.Group label="Workspace">
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuLink href="/" icon={<Icon icon={homeIcon} decorative />} current>
                  Home
                </Sidebar.MenuLink>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuLink
                  href="/inbox"
                  icon={<Icon icon={inboxIcon} decorative />}
                  badge="12"
                >
                  Inbox
                </Sidebar.MenuLink>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar.Root>
      <Sidebar.Inset>
        <Sidebar.Trigger />
        <Heading level={1}>Home</Heading>
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}
