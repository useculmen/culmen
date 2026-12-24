"use client";

import "@culmen/css/kbd.css";
import "@culmen/css/text.css";
import { Text } from "../text/index.ts";
import { Kbd } from "./index.ts";

export function Example() {
  return (
    <Text>
      Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.
    </Text>
  );
}
