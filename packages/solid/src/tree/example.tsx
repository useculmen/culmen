import "@culmen/css/tree.css";
import { createSignal } from "solid-js";
import { Tree, type TreeItemData } from "./tree.tsx";

const files: TreeItemData[] = [
  { value: "src", label: "src", children: [{ value: "src/index.ts", label: "index.ts" }] },
  { value: "package.json", label: "package.json" },
];

export function Example() {
  const [open, setOpen] = createSignal<string | null>("src/index.ts");
  return (
    <Tree.Root
      aria-label="Project files"
      items={files}
      defaultExpanded={["src"]}
      value={open()}
      onValueChange={setOpen}
    />
  );
}
