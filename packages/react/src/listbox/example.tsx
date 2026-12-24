"use client";

import "@culmen/css/listbox.css";
import { useState } from "react";
import { Listbox } from "./listbox.tsx";

export function Example() {
  const [zone, setZone] = useState<string | null>("utc");
  return (
    <Listbox
      value={zone}
      onValueChange={setZone}
      label="Time zone"
      description="Used for reminders and due dates."
      items={[
        { value: "utc", label: "UTC" },
        { value: "cet", label: "Amsterdam" },
        { value: "ist", label: "Kolkata" },
        { value: "jst", label: "Tokyo", disabled: true },
      ]}
    />
  );
}
