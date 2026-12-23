import "@culmen/css/field.css";
import "@culmen/css/number-field.css";
import spec from "@culmen/core/specs/number-field";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { NumberField } from "./number-field.tsx";

const meta = {
  title: "Components/Forms/NumberField",
  component: NumberField,
  parameters: { spec },
  args: {
    label: "Seats",
    description: "Each seat is one person on the team.",
    min: 1,
    max: 50,
    defaultValue: 5,
    locale: "en-US",
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "12rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof NumberField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <NumberField key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Currency: Story = {
  args: {
    label: "Budget",
    description: "Billed monthly.",
    format: { style: "currency", currency: "USD" },
    min: 0,
    max: 100_000,
    step: 50,
    defaultValue: 1250,
  },
};

export const AtLimit: Story = { args: { defaultValue: 50 } };

export const Invalid: Story = {
  args: {
    invalid: true,
    required: true,
    defaultValue: null,
    error: "Enter how many seats you need.",
  },
};

export const Disabled: Story = { args: { disabled: true } };
