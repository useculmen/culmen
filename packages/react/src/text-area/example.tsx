"use client";

import "@culmen/css/text-area.css";
import { TextArea } from "./index.ts";

export function Example() {
  return <TextArea label="Notes" name="notes" description="Shown to everyone on the project." />;
}
