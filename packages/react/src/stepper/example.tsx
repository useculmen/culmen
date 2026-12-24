"use client";

import "@culmen/css/stepper.css";
import { useState } from "react";
import { Stepper } from "./index.ts";

export function Example() {
  const [step, setStep] = useState(1);
  return (
    <Stepper
      steps={[{ label: "Cart" }, { label: "Delivery" }, { label: "Payment" }]}
      current={step}
      onCurrentChange={setStep}
    />
  );
}
