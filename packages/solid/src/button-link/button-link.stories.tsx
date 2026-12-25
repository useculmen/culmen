import "@culmen/css/button-link.css";
import spec from "@culmen/core/specs/button-link";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ButtonLink } from "./button-link.tsx";

const meta = {
  title: "Components/Actions/ButtonLink",
  component: ButtonLink,
  parameters: { spec },
  args: { href: "https://example.com/projects/new", children: "New project" },
} satisfies Meta<typeof ButtonLink>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.75rem" }}>
      <ButtonLink {...args} startIcon="add" />
      <ButtonLink {...args} variant="outline" endIcon="external-link">
        Open the docs
      </ButtonLink>
      <ButtonLink {...args} variant="ghost" endIcon="arrow-right">
        Skip
      </ButtonLink>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", "flex-wrap": "wrap", gap: "0.75rem", "align-items": "center" }}>
      <ButtonLink {...args} size="sm" />
      <ButtonLink {...args} size="md" />
      <ButtonLink {...args} size="lg" />
    </div>
  ),
};
