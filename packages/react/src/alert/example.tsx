"use client";

import "@culmen/css/alert.css";
import { Alert } from "./index.ts";

export function Example() {
  return (
    <Alert
      variant="danger"
      title="Payment failed"
      description="Update your card to keep your plan."
    />
  );
}
