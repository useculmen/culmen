import "@culmen/css/stack.css";
import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/stack";
import { For } from "solid-js";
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

export const Gaps: Story = {
  render: (args) => (
    <Stack {...args} direction="row" align="start" gap="3" wrap>
      <For each={spec.props.gap.type}>
        {(gap) => (
          <Stack gap={gap} style={{ "inline-size": "2rem" }}>
            <Badge>{gap}</Badge>
            <Badge variant="accent">{gap}</Badge>
            <Badge variant="success">{gap}</Badge>
          </Stack>
        )}
      </For>
    </Stack>
  ),
};

export const Alignment: Story = {
  render: (args) => (
    <Stack {...args} gap="4">
      <For each={spec.props.align.type}>
        {(align) => (
          <Stack
            direction="row"
            gap="2"
            align={align}
            style={{ "inline-size": "18rem", "min-block-size": "3rem" }}
          >
            <Badge>{align}</Badge>
            <Badge variant="accent" style={{ "font-size": "1.5rem" }}>
              Tall
            </Badge>
            <Badge variant="success">Short</Badge>
          </Stack>
        )}
      </For>
    </Stack>
  ),
};

export const Justification: Story = {
  render: (args) => (
    <Stack {...args} gap="4">
      <For each={spec.props.justify.type}>
        {(justify) => (
          <Stack direction="row" gap="2" justify={justify} style={{ "inline-size": "18rem" }}>
            <Badge>{justify}</Badge>
            <Badge variant="accent">Two</Badge>
            <Badge variant="success">Three</Badge>
          </Stack>
        )}
      </For>
    </Stack>
  ),
};

export const Wrapping: Story = {
  render: (args) => (
    <Stack {...args} direction="row" gap="2" wrap style={{ "inline-size": "14rem" }}>
      <Badge>Design systems</Badge>
      <Badge variant="accent">Accessibility</Badge>
      <Badge variant="success">Solid</Badge>
      <Badge variant="warning">Tokens</Badge>
      <Badge>Documentation</Badge>
      <Badge variant="danger">Breaking change</Badge>
    </Stack>
  ),
};
