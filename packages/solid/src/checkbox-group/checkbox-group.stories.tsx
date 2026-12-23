import "@culmen/css/checkbox-group.css";
import spec from "@culmen/core/specs/checkbox-group";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { CheckboxGroup } from "./checkbox-group.tsx";

const meta = {
  title: "Components/Forms/CheckboxGroup",
  component: CheckboxGroup,
  parameters: { spec },
  args: {
    label: "Reach me by",
    description: "We only write about your orders.",
    items: [
      { value: "email", label: "Email" },
      { value: "sms", label: "Text message" },
      { value: "phone", label: "Phone", disabled: true },
    ],
  },
} satisfies Meta<typeof CheckboxGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Checked: Story = { args: { defaultValue: ["email", "sms"] } };

export const Horizontal: Story = { args: { orientation: "horizontal", defaultValue: ["email"] } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose at least one." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: ["email"] } };

export const Cards: Story = {
  args: {
    card: true,
    items: [
      { value: "mentions", label: "Mentions", description: "When someone writes your name." },
      { value: "reviews", label: "Reviews", description: "When a change waits for you." },
      { value: "digest", label: "Weekly digest", description: "Every Monday morning." },
    ],
    defaultValue: ["mentions"],
  },
};
