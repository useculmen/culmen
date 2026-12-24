import "@culmen/css/field.css";
import "@culmen/css/tags-input.css";
import spec from "@culmen/core/specs/tags-input";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { TagsInput } from "./tags-input.tsx";

const meta = {
  title: "Components/Forms/TagsInput",
  component: TagsInput,
  parameters: { spec },
  args: {
    label: "Keywords",
    description: "Press Enter or a comma after each one.",
    placeholder: "Add a keyword",
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TagsInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Filled: Story = {
  args: { defaultValue: ["Accessibility", "Design tokens", "Forms", "Solid"] },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <TagsInput key={size} {...args} size={size} label={size} defaultValue={["Forms"]} />
      ))}
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Add at least one keyword." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: ["Forms", "Solid"] } };
