"use client";

import "@culmen/css/shimmer.css";
import "@culmen/css/text.css";
import { Text } from "../text/index.ts";
import { Shimmer } from "./index.ts";

export function Example() {
  return (
    <Text as="p">
      <Shimmer>Reading upload.ts</Shimmer>
    </Text>
  );
}
