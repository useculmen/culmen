"use client";

import "@culmen/css/calendar.css";
import { useState } from "react";
import { Calendar } from "./index.ts";

export function Example() {
  const [date, setDate] = useState<string | null>("2026-10-14");
  return (
    <Calendar
      mode="single"
      value={date}
      onValueChange={(value) => setDate(typeof value === "string" ? value : null)}
      unavailable={["2026-10-20"]}
    />
  );
}
