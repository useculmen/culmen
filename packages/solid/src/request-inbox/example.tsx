import "@culmen/css/request-inbox.css";
import type { RequestRow } from "@culmen/core";
import { createSignal } from "solid-js";
import { RequestInbox } from "./request-inbox.tsx";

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
  const [open, setOpen] = createSignal<string | null>("migration");
  return <RequestInbox items={requests} value={open()} onValueChange={setOpen} />;
}
