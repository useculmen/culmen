"use client";

import "@culmen/css/collapsible.css";
import { Collapsible } from "./index.ts";

export function Example() {
  return (
    <Collapsible.Root>
      <Collapsible.Trigger>Shipping details</Collapsible.Trigger>
      <Collapsible.Panel>Orders ship within two business days.</Collapsible.Panel>
    </Collapsible.Root>
  );
}
