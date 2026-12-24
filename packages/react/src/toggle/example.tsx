"use client";

import "@culmen/css/toggle.css";
import { useState } from "react";
import { Toggle } from "./index.ts";

export function Example() {
  const [bold, setBold] = useState(false);
  return (
    <Toggle pressed={bold} onPressedChange={setBold}>
      Bold
    </Toggle>
  );
}
