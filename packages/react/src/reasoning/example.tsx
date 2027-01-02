"use client";

import "@culmen/css/reasoning.css";
import { Reasoning } from "./index.ts";

export function Example() {
  return <Reasoning duration={4}>The helper returns after the first error.</Reasoning>;
}
