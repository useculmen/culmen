"use client";

import "@culmen/css/ai-label.css";
import { AiLabel } from "./index.ts";

export function Example() {
  return (
    <AiLabel confidence="low">It found no invoice for March. Check the total by hand.</AiLabel>
  );
}
