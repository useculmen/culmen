import "@culmen/css/file-changes.css";
import spec from "@culmen/core/specs/file-changes";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { FileChanges } from "./file-changes.tsx";

const meta = {
  title: "Components/Data display/FileChanges",
  component: FileChanges,
  parameters: { spec },
  args: {
    files: [
      { path: "src/retry.ts", status: "modified", additions: 12, deletions: 3 },
      { path: "src/retry.test.ts", status: "added", additions: 48 },
      { path: "src/legacy-retry.ts", status: "deleted", deletions: 20 },
      { path: "docs/retries.md", status: "renamed", additions: 2, deletions: 2 },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <FileChanges {...args} />
    </div>
  ),
} satisfies Meta<typeof FileChanges>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FilesThatOpen: Story = {
  args: { onSelect: fn() },
};
