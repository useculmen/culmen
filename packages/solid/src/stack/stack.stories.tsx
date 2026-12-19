import "@culmen/css/stack.css";
import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/stack";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Stack } from "./stack.tsx";

const meta = {
  title: "Foundations/Stack",
  component: Stack,
  parameters: { spec },
  render: (args) => (
    <Stack {...args} style={{ "inline-size": "18rem" }}>
      <Badge>Draft</Badge>
      <Badge variant="accent">In review</Badge>
      <Badge variant="success">Published</Badge>
    </Stack>
  ),
} satisfies Meta<typeof Stack>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Column: Story = {};

export const Row: Story = { args: { direction: "row", gap: "2", align: "center" } };

export const SpaceBetween: Story = {
  args: { direction: "row", justify: "between", align: "center" },
};
