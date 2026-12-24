"use client";

import "@culmen/css/tool-call.css";
import { ToolCall } from "./index.ts";

export function Example() {
  return (
    <ToolCall tool="search_docs" status="done">
      query: streaming markdown
    </ToolCall>
  );
}
