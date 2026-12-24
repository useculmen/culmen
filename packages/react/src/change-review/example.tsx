"use client";

import "@culmen/css/change-review.css";
import type { StagedChange } from "@culmen/core/engines/operate";
import { useState } from "react";
import { ChangeReview } from "./change-review.tsx";

const renamed: StagedChange = {
  id: "1",
  target: "Project name",
  key: "value",
  label: "Project name",
  before: "Apollo",
  after: "Atlas",
  by: { kind: "agent", id: "planner", name: "Planner" },
  at: 0,
  status: "open",
  applied: true,
  covered: false,
  saving: false,
};

export function Example() {
  const [changes, setChanges] = useState<readonly StagedChange[]>([renamed]);
  const settle = (ids: readonly string[], status: "kept" | "undone") =>
    setChanges((all) =>
      all.map((change) =>
        ids.includes(change.id) ? { ...change, status, applied: status === "kept" } : change,
      ),
    );
  return (
    <ChangeReview
      changes={changes}
      onKeep={(ids) => settle(ids, "kept")}
      onUndo={(ids) => settle(ids, "undone")}
    />
  );
}
