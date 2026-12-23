import "@culmen/css/field.css";
import "@culmen/css/text-area.css";
import spec from "@culmen/core/specs/text-area";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextArea } from "./text-area.tsx";

const meta = {
  title: "Components/Forms/TextArea",
  component: TextArea,
  parameters: { spec },
  args: { label: "Notes", description: "Shown to everyone on the project." },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextArea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <TextArea key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Filled: Story = {
  args: { defaultValue: "Ship the form components.\nThen write the docs." },
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Add a note before you continue." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "Locked by an admin." } };

export const Grow: Story = {
  args: {
    grow: true,
    defaultValue:
      "Ship the form components.\nThen write the docs.\nThen tell everyone.\nThen rest.",
  },
};

export const CharacterLimit: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <TextArea {...args} characterLimit={80} defaultValue="Ship the form components." />
      <TextArea {...args} characterLimit={20} defaultValue="Ship the form components." />
    </div>
  ),
};
