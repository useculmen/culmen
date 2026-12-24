"use client";

import "@culmen/css/toggle.css";
import "@culmen/css/toggle-group.css";
import { useState } from "react";
import { Toggle } from "../toggle/index.ts";
import { ToggleGroup } from "./index.ts";

export function Example() {
  const [alignment, setAlignment] = useState<string[]>(["start"]);
  return (
    <ToggleGroup
      aria-label="Text alignment"
      value={alignment}
      onValueChange={setAlignment}
      deselectable={false}
    >
      <Toggle variant="outline" value="start">
        Start
      </Toggle>
      <Toggle variant="outline" value="center">
        Center
      </Toggle>
      <Toggle variant="outline" value="end">
        End
      </Toggle>
    </ToggleGroup>
  );
}
