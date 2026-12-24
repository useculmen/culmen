"use client";

import "@culmen/css/date-range-picker.css";
import { useState } from "react";
import { type DateRange, DateRangePicker } from "./index.ts";

export function Example() {
  const [stay, setStay] = useState<DateRange | null>(null);
  return (
    <DateRangePicker
      value={stay}
      onValueChange={setStay}
      label="Stay"
      description="Type each date or pick them."
    />
  );
}
