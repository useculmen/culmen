"use client";

import "@culmen/css/checkbox.css";
import { useState } from "react";
import { Checkbox } from "./index.ts";

export function Example() {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox checked={checked} onCheckedChange={setChecked}>
      Email me product updates
    </Checkbox>
  );
}
