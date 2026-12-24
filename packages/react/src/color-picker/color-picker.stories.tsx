import "@culmen/css/field.css";
import "@culmen/css/color-picker.css";
import spec from "@culmen/core/specs/color-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ColorPicker } from "./color-picker.tsx";

const presets = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#0ea5e9", "#6366f1", "#a855f7"];

const meta = {
  title: "Components/Forms/ColorPicker",
  component: ColorPicker,
  parameters: { spec },
  args: { label: "Brand color", defaultValue: "#0ea5e9", presets },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "16rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ColorPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Empty: Story = {
  args: { defaultValue: "", placeholder: "#000000", description: "Leave it empty for no color." },
};

export const SeeThrough: Story = {
  args: { alpha: true, defaultValue: "#0ea5e980", label: "Overlay color" },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <ColorPicker key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, defaultValue: "", error: "Pick a brand color." },
};

export const Disabled: Story = { args: { disabled: true } };
