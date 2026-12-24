"use client";

import "@culmen/css/code-block.css";
import { CodeBlock } from "./index.ts";

export function Example() {
  return <CodeBlock language="ts" code="const answer = 42;" />;
}
