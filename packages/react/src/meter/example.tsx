"use client";

import "@culmen/css/meter.css";
import { Meter } from "./index.ts";

export function Example() {
  return <Meter label="Storage used" value={40} />;
}
