"use client";

import "@culmen/css/tabs.css";
import "@culmen/css/text.css";
import "@culmen/css/text-field.css";
import { TextField } from "../text-field/index.ts";
import { Text } from "../text/index.ts";
import { Tabs } from "./index.ts";

export function Example() {
  return (
    <Tabs.Root defaultValue="profile">
      <Tabs.List aria-label="Settings">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
        <Tabs.Tab value="billing">Billing</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="profile">
        <TextField label="Display name" name="displayName" defaultValue="Ada Lovelace" />
      </Tabs.Panel>
      <Tabs.Panel value="billing">
        <Text>Manage your plan and invoices.</Text>
      </Tabs.Panel>
    </Tabs.Root>
  );
}
