import "@culmen/css/checkbox.css";
import spec from "@culmen/core/specs/checkbox";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Checkbox } from "./checkbox.tsx";

const meta = {
  title: "Components/Forms/Checkbox",
  component: Checkbox,
  parameters: { spec },
  args: { children: "Email me product updates" },
} satisfies Meta<typeof Checkbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Checked: Story = { args: { defaultChecked: true } };

export const Indeterminate: Story = {
  args: { indeterminate: true, children: "All notifications" },
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose this to go on." },
};

export const Disabled: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <Checkbox {...args} disabled />
      <Checkbox {...args} disabled defaultChecked />
    </div>
  ),
};

export const Card: Story = {
  args: { card: true, description: "About one message each month.", defaultChecked: true },
};
