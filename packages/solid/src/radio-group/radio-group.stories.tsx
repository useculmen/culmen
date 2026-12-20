import "@culmen/css/radio-group.css";
import spec from "@culmen/core/specs/radio-group";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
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
