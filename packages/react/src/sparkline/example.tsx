"use client";

import "@culmen/css/sparkline.css";
import { Sparkline } from "./index.ts";

const revenue = [31, 34, 33, 39, 42, 48];

export function Example() {
  return <Sparkline values={revenue} label="Revenue rose from $31k to $48k in six weeks" />;
}
