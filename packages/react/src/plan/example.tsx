"use client";

import "@culmen/css/plan.css";
import { Plan } from "./index.ts";

export function Example() {
  return (
    <Plan
      title="Fix the flaky upload test"
      steps={[
        { label: "Reproduce the failure", status: "done" },
        { label: "Find the race in the retry loop", status: "done" },
        { label: "Write the fix", status: "running" },
        { label: "Run the full suite", status: "pending" },
      ]}
    />
  );
}
