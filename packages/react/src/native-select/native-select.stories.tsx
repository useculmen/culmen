import "@culmen/css/field.css";
import "@culmen/css/native-select.css";
import spec from "@culmen/core/specs/native-select";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { NativeSelect } from "./native-select.tsx";

const meta = {
  title: "Components/Forms/NativeSelect",
  component: NativeSelect,
  parameters: { spec },
  args: {
    label: "Role",
    description: "Editors can change content but not billing.",
    placeholder: "Choose a role",
    items: [
      { value: "viewer", label: "Viewer" },
      { value: "editor", label: "Editor" },
      { value: "owner", label: "Owner", disabled: true },
      { value: "admin", label: "Admin" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NativeSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <NativeSelect key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Selected: Story = { args: { defaultValue: "editor" } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose a role for this person." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "viewer" } };
