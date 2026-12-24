"use client";

import "@culmen/css/segmented-bar.css";
import { SegmentedBar } from "./segmented-bar.tsx";

export function Example() {
  return (
    <SegmentedBar
      aria-label="Storage by file type"
      format={{ style: "unit", unit: "gigabyte" }}
      segments={[
        { label: "Images", value: 40 },
        { label: "Documents", value: 25 },
        { label: "Video", value: 10 },
      ]}
      max={100}
      remainderLabel="Free"
    />
  );
}
