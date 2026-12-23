import "@culmen/css/radio-group.css";
import spec from "@culmen/core/specs/radio-group";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RadioGroup } from "./radio-group.tsx";

const meta = {
  title: "Components/Forms/RadioGroup",
  component: RadioGroup,
  parameters: { spec },
  args: {
    label: "Plan",
    description: "You can change it later.",
    items: [
      { value: "free", label: "Free" },
      { value: "pro", label: "Pro" },
      { value: "enterprise", label: "Enterprise", disabled: true },
    ],
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Checked: Story = { args: { defaultValue: "pro" } };

export const Horizontal: Story = { args: { orientation: "horizontal", defaultValue: "free" } };

export const Invalid: Story = { args: { invalid: true, required: true, error: "Choose a plan." } };

export const Disabled: Story = { args: { disabled: true, defaultValue: "free" } };

const plans = [
  { value: "free", label: "Free", description: "One project and two people." },
  { value: "pro", label: "Pro", description: "Any number of projects, for up to ten people." },
  { value: "enterprise", label: "Enterprise", description: "Ask us for a price.", disabled: true },
];

export const Cards: Story = { args: { card: true, items: plans, defaultValue: "pro" } };

export const CardsSideBySide: Story = {
  args: { card: true, orientation: "horizontal", items: plans, defaultValue: "free" },
  parameters: { screenshot: { width: 800, height: 240 } },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "min(44rem, 90vi)" }}>
        <Story />
      </div>
    ),
  ],
};
