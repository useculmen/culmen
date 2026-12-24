"use client";

import "@culmen/css/autocomplete.css";
import { Autocomplete } from "./autocomplete.tsx";

export function Example() {
  return (
    <Autocomplete
      label="Job title"
      name="jobTitle"
      description="Pick a suggestion or type your own."
      placeholder="Product designer"
      items={["Account manager", "Data analyst", "Designer", "Developer", "Product manager"]}
    />
  );
}
