"use client";

import "@culmen/css/number-field.css";
import { useState } from "react";
import { NumberField } from "./index.ts";

export function Example() {
  const [seats, setSeats] = useState<number | null>(5);
  return (
    <NumberField
      label="Seats"
      description="From 1 to 50. A number outside that becomes the nearest one."
      min={1}
      max={50}
      value={seats}
      onValueChange={setSeats}
    />
  );
}
