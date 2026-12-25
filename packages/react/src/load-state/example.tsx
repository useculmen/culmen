"use client";

import "@culmen/css/empty.css";
import "@culmen/css/load-state.css";
import { useState } from "react";
import { Empty } from "../empty/index.ts";
import { LoadState } from "./index.ts";

export function Example() {
  const [status, setStatus] = useState<"running" | "failed" | "done">("done");
  const projects = ["Atlas", "Beacon"];
  return (
    <LoadState
      label="Projects"
      status={status}
      empty={projects.length === 0}
      emptyState={<Empty title="No projects yet" />}
      onRetry={() => setStatus("done")}
    >
      <ul>
        {projects.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </LoadState>
  );
}
