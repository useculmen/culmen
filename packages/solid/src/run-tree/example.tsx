import "@culmen/css/run-tree.css";
import type { RunRow } from "@culmen/core";
import { createSignal } from "solid-js";
import { RunTree } from "./run-tree.tsx";

const runs: RunRow[] = [
  {
    id: "release",
    title: "Prepare release 2.4",
    agent: "Release agent",
    status: "waiting",
    waiting: 1,
    children: [
      { id: "tests", title: "Fix the flaky test", status: "running" },
      { id: "notes", title: "Write the release notes", status: "done" },
    ],
  },
];

export function Example() {
  const [open, setOpen] = createSignal<string | null>("tests");
  return <RunTree items={runs} value={open()} onValueChange={setOpen} />;
}
