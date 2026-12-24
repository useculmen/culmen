"use client";

import "@culmen/css/radio-group.css";
import { useState } from "react";
import { RadioGroup } from "./index.ts";

export function Example() {
  const [plan, setPlan] = useState<string | null>("free");
  return (
    <RadioGroup
      label="Plan"
      description="You can change it later."
      items={[
        { value: "free", label: "Free" },
        { value: "pro", label: "Pro" },
      ]}
      value={plan}
      onValueChange={setPlan}
    />
  );
}
