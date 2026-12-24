"use client";

import "@culmen/css/request-form.css";
import "@culmen/css/text.css";
import type { FormField, FormValues } from "@culmen/core";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { RequestForm } from "./index.ts";

const requests: { id: string; title: string; fields: FormField[] }[] = [
  {
    id: "deploy",
    title: "Where should I deploy the preview?",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "copies", label: "Copies", type: "integer", min: 1, max: 5, value: 1 },
    ],
  },
];

export function Example() {
  const [answers, setAnswers] = useState<Record<string, FormValues>>({});
  const open = requests.filter(({ id }) => !answers[id]);
  if (open.length === 0) return <Text>Thanks, the deploy has started.</Text>;
  return open.map(({ id, title, fields }) => (
    <RequestForm
      key={id}
      title={title}
      fields={fields}
      onAnswer={(values) => setAnswers((all) => ({ ...all, [id]: values }))}
    />
  ));
}
