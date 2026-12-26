"use client";

import "@culmen/css/form.css";
import "@culmen/css/text.css";
import { defineFields } from "@culmen/core/engines/form";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { Form } from "./index.ts";

const fields = defineFields([
  { name: "email", label: "Email", type: "email", autocomplete: "email", required: true },
  { name: "topic", label: "Topic", type: "choice", options: ["Billing", "Deliveries"] },
  { name: "text", label: "What happened?", type: "text", multiline: true, required: true },
]);

export function Example() {
  const [sentTo, setSentTo] = useState<string>();
  if (sentTo) return <Text>We answer at {sentTo} within a day.</Text>;
  return (
    <Form
      title="Contact us"
      fields={fields}
      submitLabel="Send"
      onSave={({ email }) => {
        setSentTo(email);
      }}
    />
  );
}
