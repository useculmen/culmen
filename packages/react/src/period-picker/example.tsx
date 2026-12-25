"use client";

import "@culmen/css/period-picker.css";
import { useState } from "react";
import { PeriodPicker } from "./index.ts";

export function Example() {
  const [month, setMonth] = useState<string | null>(null);
  return (
    <PeriodPicker
      label="Report month"
      description="Type it or pick it."
      value={month}
      onValueChange={setMonth}
    />
  );
}
