"use client";

import "@culmen/css/tooltip.css";
import { Tooltip } from "./index.ts";

export function Example() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger variant="outline">Save</Tooltip.Trigger>
      <Tooltip.Content side="top" align="center">
        Saves a copy to your drafts
      </Tooltip.Content>
    </Tooltip.Root>
  );
}
