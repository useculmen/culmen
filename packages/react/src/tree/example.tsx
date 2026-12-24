"use client";

import "@culmen/css/tree.css";
import { useState } from "react";
import { Tree, type TreeItemData } from "./index.ts";

const files: TreeItemData[] = [
  { value: "src", label: "src", children: [{ value: "src/index.ts", label: "index.ts" }] },
  { value: "package.json", label: "package.json" },
];

export function Example() {
  const [open, setOpen] = useState<string | null>("src/index.ts");
  return (
    <Tree.Root
      aria-label="Project files"
      items={files}
      defaultExpanded={["src"]}
      value={open}
      onValueChange={setOpen}
    />
  );
}
