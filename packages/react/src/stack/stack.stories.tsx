import "@culmen/css/stack.css";
import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/stack";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { Stack } from "./stack.tsx";

const meta = {
  title: "Foundations/Stack",
  component: Stack,
  parameters: { spec },
  render: (args) => (
    <Stack {...args} style={{ inlineSize: "18rem" }}>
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
      {spec.props.gap.type.map((gap) => (
        <Stack key={gap} gap={gap} style={{ inlineSize: "2rem" }}>
          <Badge>{gap}</Badge>
          <Badge variant="accent">{gap}</Badge>
          <Badge variant="success">{gap}</Badge>
        </Stack>
      ))}
    </Stack>
  ),
};

export const Alignment: Story = {
  render: (args) => (
    <Stack {...args} gap="4">
      {spec.props.align.type.map((align) => (
        <Stack
          key={align}
          direction="row"
          gap="2"
          align={align}
          style={{ inlineSize: "18rem", minBlockSize: "3rem" }}
        >
          <Badge>{align}</Badge>
          <Badge variant="accent" style={{ fontSize: "1.5rem" }}>
            Tall
          </Badge>
          <Badge variant="success">Short</Badge>
        </Stack>
      ))}
    </Stack>
  ),
};

export const Justification: Story = {
  render: (args) => (
    <Stack {...args} gap="4">
      {spec.props.justify.type.map((justify) => (
        <Stack
          key={justify}
          direction="row"
          gap="2"
          justify={justify}
          style={{ inlineSize: "18rem" }}
        >
          <Badge>{justify}</Badge>
          <Badge variant="accent">Two</Badge>
          <Badge variant="success">Three</Badge>
        </Stack>
      ))}
    </Stack>
  ),
};

export const Wrapping: Story = {
  render: (args) => (
    <Stack {...args} direction="row" gap="2" wrap style={{ inlineSize: "14rem" }}>
      <Badge>Design systems</Badge>
      <Badge variant="accent">Accessibility</Badge>
      <Badge variant="success">Solid</Badge>
      <Badge variant="warning">Tokens</Badge>
      <Badge>Documentation</Badge>
      <Badge variant="danger">Breaking change</Badge>
    </Stack>
  ),
};
