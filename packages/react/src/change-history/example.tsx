"use client";

import "@culmen/css/change-history.css";
import { defineFields } from "@culmen/core/engines/form";
import { restorePreview, type HistoryEntry } from "@culmen/core/engines/history";
import { useState } from "react";
import { ChangeHistory } from "./index.ts";

const fields = defineFields([
  { name: "status", label: "Status", type: "choice", options: ["Packed", "Shipped"] },
]);

export function Example() {
  const [entries, setEntries] = useState<readonly HistoryEntry[]>([
    {
      id: "sent",
      time: "2026-03-12T11:05Z",
      by: { kind: "person", id: "ada", name: "Ada Okafor" },
      changes: [{ field: "status", before: "Packed", after: "Shipped" }],
    },
  ]);
  return (
    <ChangeHistory
      label="Order history"
      entries={entries}
      fields={fields}
      onRestore={(id) => {
        const { back: changes } = restorePreview(entries, id, fields);
        setEntries((all) => [
          { id: crypto.randomUUID(), time: new Date().toISOString(), changes, restoredFrom: id },
          ...all,
        ]);
      }}
    />
  );
}
