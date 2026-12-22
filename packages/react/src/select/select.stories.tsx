import "@culmen/css/field.css";
import "@culmen/css/select.css";
import spec from "@culmen/core/specs/select";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Select } from "./select.tsx";

const meta = {
  title: "Components/Forms/Select",
  component: Select,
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
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <Select key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Selected: Story = { args: { defaultValue: "editor" } };

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose a role for this person." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "viewer" } };

const permissions = [
  { value: "read", label: "Read files", group: "Files" },
  { value: "write", label: "Change files", group: "Files" },
  { value: "invite", label: "Invite people", group: "People" },
  { value: "remove", label: "Remove people", group: "People" },
];

export const Multiple: Story = {
  render: () => (
    <Select
      multiple
      clearable
      label="Permissions"
      items={permissions}
      defaultValue={["read", "write", "invite"]}
    />
  ),
};

export const SearchAndGroups: Story = {
  render: () => (
    <Select
      searchable
      clearable
      label="Permission"
      placeholder="Choose a permission"
      items={permissions}
    />
  ),
};
