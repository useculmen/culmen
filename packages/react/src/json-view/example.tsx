"use client";

import "@culmen/css/json-view.css";
import { JsonView } from "./index.ts";

const response = { id: "inv_42", paid: false, lines: [{ name: "Seats", count: 12 }] };

export function Example() {
  return <JsonView aria-label="Response" value={response} defaultExpanded={["/lines"]} />;
}
