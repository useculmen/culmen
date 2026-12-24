"use client";

import "@culmen/css/checkpoint.css";
import { useState } from "react";
import { Checkpoint } from "./index.ts";

export function Example() {
  const [restored, setRestored] = useState(false);
  return (
    <Checkpoint
      label={restored ? "Restored" : "Before the refactor"}
      time="2 minutes ago"
      onRestore={() => setRestored(true)}
    />
  );
}
