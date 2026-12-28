"use client";

import "@culmen/css/code-field.css";
import { CodeField } from "./index.ts";

const columns = [
  { label: "customer_id", detail: "integer" },
  { label: "created_at", detail: "timestamp" },
  { label: "count", insert: "count()", detail: "function" },
];

export function Example() {
  return (
    <CodeField
      label="Query"
      name="query"
      language="sql"
      lineNumbers
      completions={columns}
      defaultValue="select customer_id from orders"
    />
  );
}
