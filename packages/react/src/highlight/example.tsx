"use client";

import "@culmen/css/highlight.css";
import "@culmen/css/text.css";
import { Text } from "../text/index.ts";
import { Highlight } from "./index.ts";

export function Example() {
  return (
    <Text>
      <Highlight text="Retry the upload after a timeout" query="upload" />
    </Text>
  );
}
