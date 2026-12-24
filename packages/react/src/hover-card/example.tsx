"use client";

import "@culmen/css/hover-card.css";
import { HoverCard } from "./index.ts";

export function Example() {
  return (
    <HoverCard.Root>
      <HoverCard.Trigger href="/people/ada">@ada</HoverCard.Trigger>
      <HoverCard.Content side="bottom" align="center">
        <strong>Ada Lovelace</strong>
        <span>Maintainer of the analytical engine docs.</span>
      </HoverCard.Content>
    </HoverCard.Root>
  );
}
