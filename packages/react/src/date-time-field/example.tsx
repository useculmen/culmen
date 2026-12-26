"use client";

import "@culmen/css/date-time-field.css";
import { useState } from "react";
import { DateTimeField } from "./index.ts";

export function Example() {
  const [start, setStart] = useState<string | null>(null);
  return (
    <DateTimeField
      label="Starts"
      description="In your local time."
      name="start"
      value={start}
      onValueChange={setStart}
    />
  );
}
