"use client";

import "@culmen/css/separator.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import { Stack } from "../stack/index.ts";
import { Text } from "../text/index.ts";
import { Separator } from "./index.ts";

export function Example() {
  return (
    <Stack gap="3">
      <Text>Account</Text>
      <Separator />
      <Text>Sign out</Text>
    </Stack>
  );
}
