"use client";

import "@culmen/css/time-field.css";
import { TimeField } from "./index.ts";

export function Example() {
  return <TimeField label="Meeting time" name="time" defaultValue="14:30" />;
}
