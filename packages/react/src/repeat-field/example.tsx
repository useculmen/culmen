"use client";

import "@culmen/css/repeat-field.css";
import { useState } from "react";
import { RepeatField } from "./index.ts";

export function Example() {
  const [repeat, setRepeat] = useState<string | null>("FREQ=WEEKLY");
  return (
    <RepeatField
      label="Repeats"
      start="2027-03-09T10:00"
      value={repeat}
      onValueChange={setRepeat}
    />
  );
}
