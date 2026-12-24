"use client";

import "@culmen/css/flow-walkthrough.css";
import { FlowWalkthrough } from "./flow-walkthrough.tsx";
import type { FlowStep } from "./types.ts";

const steps: FlowStep[] = [
  { id: "sign-up", stage: "Registration", title: "Create an account" },
  {
    id: "plan",
    stage: "Billing",
    title: "Pick a plan",
    next: [
      { to: "home", label: "Free" },
      { to: "pay", label: "Pro" },
    ],
  },
  { id: "pay", stage: "Billing", title: "Pay for Pro" },
  { id: "home", stage: "Everyday use", title: "Use the app" },
];

export function Example() {
  return (
    <FlowWalkthrough aria-label="How Acme works" steps={steps}>
      {(step) => <h3>{step.title}</h3>}
    </FlowWalkthrough>
  );
}
