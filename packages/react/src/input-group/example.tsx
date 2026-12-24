"use client";

import "@culmen/css/input-group.css";
import { InputGroup } from "./index.ts";

export function Example() {
  return (
    <InputGroup
      label="Website"
      name="website"
      description="Shown on your public profile."
      start="https://"
      end=".com"
      placeholder="example"
    />
  );
}
