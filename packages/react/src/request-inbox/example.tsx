"use client";

import "@culmen/css/request-inbox.css";
import type { RequestRow } from "@culmen/core";
import { useState } from "react";
import { RequestInbox } from "./index.ts";

const requests: RequestRow[] = [
  {
    id: "migration",
    title: "Run the database migration",
    kind: "approval",
    agent: "Release agent",
    description: "Adds a column to 2 million rows",
  },
  { id: "region", title: "Which region should the test use?", kind: "question" },
];

export function Example() {
  const [open, setOpen] = useState<string | null>("migration");
  return <RequestInbox items={requests} value={open} onValueChange={(next) => setOpen(next)} />;
}
