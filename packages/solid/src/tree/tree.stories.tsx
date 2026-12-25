import "@culmen/css/tree.css";
import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/tree";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Tree, type TreeItemData } from "./tree.tsx";

const files: TreeItemData[] = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "src/index.ts", label: "index.ts" },
      {
        value: "src/routes",
        label: "routes",
        children: [
          { value: "src/routes/home.tsx", label: "home.tsx" },
          { value: "src/routes/settings.tsx", label: "settings.tsx" },
        ],
      },
      {
        value: "src/lib",
        label: "lib",
        children: [{ value: "src/lib/format.ts", label: "format.ts" }],
      },
    ],
  },
  { value: "package.json", label: "package.json" },
  { value: "README.md", label: "README.md" },
  { value: "pnpm-lock.yaml", label: "pnpm-lock.yaml", disabled: true },
];

const changed: Record<string, string> = {
  "src/routes/settings.tsx": "Modified",
  "src/lib/format.ts": "Added",
};

const meta = {
  title: "Components/Data display/Tree",
  component: Tree.Root,
  parameters: { spec },
  args: {
    "aria-label": "Project files",
    items: files,
    defaultExpanded: ["src", "src/routes"],
    defaultValue: "src/routes/home.tsx",
  },
  render: (args) => (
    <div style={{ "inline-size": "18rem" }}>
      <Tree.Root {...args} />
    </div>
  ),
} satisfies Meta<typeof Tree.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Files: Story = {};

export const Checkboxes: Story = {
  args: {
    mode: "none",
    checkable: true,
    defaultValue: null,
    defaultChecked: ["src/routes/home.tsx", "src/lib/format.ts"],
    defaultExpanded: ["src", "src/routes", "src/lib"],
  },
};

export const CustomLabels: Story = {
  args: {
    defaultExpanded: ["src", "src/routes", "src/lib"],
    renderLabel: (item) => (
      <span style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
        {item.label}
        {changed[item.value] && (
          <Badge variant={changed[item.value] === "Added" ? "success" : "warning"}>
            {changed[item.value]}
          </Badge>
        )}
      </span>
    ),
  },
};

export const Movable: Story = {
  render: (args) => (
    <div style={{ "inline-size": "18rem" }}>
      <Tree.Root {...args} items={undefined!} defaultItems={files} onItemsChange={() => {}} />
    </div>
  ),
};
