"use client";

import "@culmen/css/drawer.css";
import { downloadIcon } from "@culmen/icons";
import { Drawer } from "./index.ts";

export function Example() {
  return (
    <Drawer.Root side="right" size="md">
      <Drawer.Trigger variant="outline">Invoice 1041</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header
          expandable
          actions={[
            {
              id: "download",
              label: "Download",
              icon: downloadIcon,
              onSelect: () => window.open("/invoices/1041.pdf"),
            },
          ]}
        >
          <Drawer.Title>Invoice 1041</Drawer.Title>
          <Drawer.Description>Paid on October 21, 2026</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <p>Design review for Acme Studio, $1,555.00.</p>
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.Close variant="outline">Done</Drawer.Close>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}
