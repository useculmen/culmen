"use client";

import "@culmen/css/popover.css";
import { Popover } from "./index.ts";

export function Example() {
  return (
    <Popover.Root>
      <Popover.Trigger variant="outline">Filters</Popover.Trigger>
      <Popover.Content side="bottom" align="center">
        <Popover.Title>Filters</Popover.Title>
        <Popover.Description>Show only issues that are still open.</Popover.Description>
        <Popover.Close size="sm">Apply</Popover.Close>
      </Popover.Content>
    </Popover.Root>
  );
}
