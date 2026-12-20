import "@culmen/css/visually-hidden.css";
import "@culmen/css/link.css";
import "@culmen/css/badge.css";
import spec from "@culmen/core/specs/visually-hidden";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Link } from "../link/link.tsx";
import { VisuallyHidden } from "./visually-hidden.tsx";

const meta = {
  title: "Foundations/VisuallyHidden",
  component: VisuallyHidden,
  parameters: { spec },
  render: (args) => (
    <Link href="https://example.com/pricing" target="_blank" rel="noreferrer">
      Pricing<VisuallyHidden {...args}> (opens in a new tab)</VisuallyHidden>
    </Link>
  ),
} satisfies Meta<typeof VisuallyHidden>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ExtraContext: Story = {};

export const CountWithMeaning: Story = {
  render: (args) => (
    <Badge variant="danger">
      12<VisuallyHidden {...args}> unread messages</VisuallyHidden>
    </Badge>
  ),
};
