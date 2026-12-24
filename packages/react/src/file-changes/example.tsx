"use client";

import "@culmen/css/file-changes.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/text.tsx";
import { FileChanges } from "./file-changes.tsx";

export function Example() {
  const [open, setOpen] = useState("src/retry.ts");
  return (
    <>
      <FileChanges
        files={[
          { path: "src/retry.ts", status: "modified", additions: 12, deletions: 3 },
          { path: "src/retry.test.ts", status: "added", additions: 48 },
        ]}
        onSelect={(file) => setOpen(file.path)}
      />
      <Text>Showing {open}</Text>
    </>
  );
}
