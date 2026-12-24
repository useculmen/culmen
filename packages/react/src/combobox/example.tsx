"use client";

import "@culmen/css/combobox.css";
import { Combobox } from "./index.ts";

export function Example() {
  return (
    <Combobox
      label="Country"
      name="country"
      description="Where the invoice is sent."
      placeholder="Search countries"
      items={[
        { value: "nl", label: "Netherlands" },
        { value: "nz", label: "New Zealand", disabled: true },
        { value: "ni", label: "Nicaragua" },
        { value: "no", label: "Norway" },
        { value: "pe", label: "Peru" },
        { value: "pt", label: "Portugal" },
      ]}
    />
  );
}
