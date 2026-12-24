"use client";

import "@culmen/css/date-picker.css";
import { useState } from "react";
import { DatePicker } from "./index.ts";

export function Example() {
  const [due, setDue] = useState<string | null>(null);
  return (
    <DatePicker
      label="Due date"
      description="Type it or pick it."
      value={due}
      onValueChange={setDue}
    />
  );
}
