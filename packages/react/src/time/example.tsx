"use client";

import "@culmen/css/time.css";
import { Time } from "./index.ts";

export function Example() {
  return (
    <p>
      Sent <Time value="2027-01-14T09:30:00Z" format="relative" />
    </p>
  );
}
