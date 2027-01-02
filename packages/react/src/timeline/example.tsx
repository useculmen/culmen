"use client";

import "@culmen/css/timeline.css";
import { Timeline } from "./index.ts";

export function Example() {
  return (
    <Timeline
      aria-label="Order history"
      events={[
        {
          id: "delivered",
          time: "2026-08-20T14:05Z",
          title: "Delivered",
          description: "Signed for at the front desk",
          tone: "success",
        },
        { id: "placed", time: "2026-08-19T16:30Z", title: "Order placed", description: "3 items" },
      ]}
    />
  );
}
