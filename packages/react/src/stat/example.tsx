"use client";

import "@culmen/css/stat.css";
import { Stat } from "./index.ts";

export function Example() {
  return <Stat label="Revenue" value="$48,250" change="Up 12.4% from last month" trend="up" />;
}
