"use client";

import "@culmen/css/accordion.css";
import { Accordion } from "./index.ts";

const faq = [
  {
    value: "shipping",
    label: "When will my order ship?",
    content: "Orders ship within two business days.",
  },
  { value: "returns", label: "Can I return an item?", content: "Yes, within 30 days of delivery." },
  { value: "gifts", label: "Do you wrap gifts?", content: "Add gift wrap at checkout." },
] as const;

export function Example() {
  return <Accordion items={faq} />;
}
