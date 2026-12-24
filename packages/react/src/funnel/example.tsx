"use client";

import "@culmen/css/funnel.css";
import { Funnel } from "./funnel.tsx";

export function Example() {
  return (
    <Funnel
      aria-label="Signup"
      steps={[
        { label: "Visited", value: 12000 },
        { label: "Signed up", value: 4500 },
        { label: "Started a trial", value: 2100 },
        { label: "Paid", value: 900 },
      ]}
    />
  );
}
