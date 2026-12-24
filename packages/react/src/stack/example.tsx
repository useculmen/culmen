"use client";

import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import { Button } from "../button/index.ts";
import { TextField } from "../text-field/index.ts";
import { Stack } from "./index.ts";

export function Example() {
  return (
    <Stack gap="4">
      <TextField label="Name" />
      <Stack direction="row" gap="2">
        <Button>Save</Button>
        <Button variant="outline">Cancel</Button>
      </Stack>
    </Stack>
  );
}
