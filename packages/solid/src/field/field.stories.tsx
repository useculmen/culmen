import "@culmen/css/field.css";
import spec from "@culmen/core/specs/field";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Field } from "./field.tsx";

const meta = {
  title: "Components/Forms/Field",
  component: Field,
  parameters: { spec },
  args: {
    label: "Email",
    description: "We only use it to reply.",
    children: (control) => <input type="email" {...control} />,
  },
} satisfies Meta<typeof Field>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Required: Story = { args: { required: true } };

export const Invalid: Story = {
  args: { invalid: true, error: "Enter an email address, like name@example.com." },
};

export const Disabled: Story = { args: { disabled: true } };
