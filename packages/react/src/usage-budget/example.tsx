"use client";

import "@culmen/css/usage-budget.css";
import { UsageBudget } from "./index.ts";

export function Example() {
  return (
    <UsageBudget
      label="Spent today"
      used={18.4}
      limit={50}
      format={{ style: "currency", currency: "USD" }}
    />
  );
}
