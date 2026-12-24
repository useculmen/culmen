"use client";

import "@culmen/css/segmented-control.css";
import { SegmentedControl } from "./segmented-control.tsx";

export function Example() {
  return (
    <SegmentedControl
      label="Billing period"
      name="billing"
      description="Yearly saves two months."
      items={["Monthly", "Yearly"]}
      defaultValue="Monthly"
    />
  );
}
