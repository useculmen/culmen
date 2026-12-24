"use client";

import "@culmen/css/checkbox-group.css";
import { CheckboxGroup } from "./index.ts";

export function Example() {
  return (
    <CheckboxGroup
      label="Reach me by"
      name="contact"
      description="We only write about your orders."
      items={[
        { value: "email", label: "Email" },
        { value: "sms", label: "Text message" },
        { value: "phone", label: "Phone", disabled: true },
      ]}
    />
  );
}
