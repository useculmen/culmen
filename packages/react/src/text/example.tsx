"use client";

import "@culmen/css/text.css";
import { Text } from "./index.ts";

export function Example() {
  return (
    <Text as="p" size="sm" tone="muted">
      Saved a minute ago.
    </Text>
  );
}
