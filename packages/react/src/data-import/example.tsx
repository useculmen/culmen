"use client";

import "@culmen/css/data-import.css";
import { defineFields } from "@culmen/core/engines/form";
import { DataImport } from "./index.ts";

const fields = defineFields([
  { name: "name", label: "Name", type: "text", required: true, aliases: ["Company"] },
  { name: "email", label: "Email", type: "email", required: true, unique: true },
  { name: "joined", label: "Customer since", type: "date" },
]);

const save = async (customers: readonly unknown[], signal: AbortSignal) => {
  const answer = await fetch("/api/customers", {
    method: "POST",
    body: JSON.stringify(customers),
    signal,
  });
  if (!answer.ok) throw new Error(`The server answered ${answer.status}.`);
};

export function Example() {
  return (
    <DataImport
      label="Import customers"
      fields={fields}
      onImport={(customers, { signal }) => save(customers, signal)}
    />
  );
}
