import "@culmen/css/switch.css";
import spec from "@culmen/core/specs/switch";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Switch } from "./switch.tsx";

const meta = {
  title: "Components/Forms/Switch",
  component: Switch,
  parameters: { spec },
  args: { children: "Show notifications" },
} satisfies Meta<typeof Switch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const On: Story = { args: { defaultChecked: true } };

export const Invalid: Story = { args: { invalid: true, required: true } };

export const Disabled: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <Switch {...args} disabled />
      <Switch {...args} disabled defaultChecked />
    </div>
  ),
};
