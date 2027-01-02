import "@culmen/css/code-field.css";
import { CodeField } from "./code-field.tsx";

const columns = [
  { label: "customer_id", description: "integer" },
  { label: "created_at", description: "timestamp" },
  { label: "count", insert: "count()", description: "function" },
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
