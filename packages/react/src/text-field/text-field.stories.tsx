import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/text-field";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { TextField } from "./text-field.tsx";

const meta = {
  title: "Components/Forms/TextField",
  component: TextField,
  parameters: { spec },
  args: {
    label: "Email",
    description: "We only use it to reply.",
    type: "email",
    onValueChange: fn(),
  },
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <TextField key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Filled: Story = { args: { defaultValue: "ada@example.com" } };

export const Placeholder: Story = { args: { placeholder: "name@example.com" } };

export const Required: Story = { args: { required: true } };

export const Invalid: Story = {
  args: {
    invalid: true,
    defaultValue: "ada@",
    error: "Enter an email address, like name@example.com.",
  },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "ada@example.com" } };

export const Grouped: Story = {
  args: {
    label: "IBAN",
    description: "It is on your bank card or in your banking app.",
    type: "text",
    autoComplete: "off",
    groups: 4,
    defaultValue: "DE89370400440532013000",
  },
};

export const LongValue: Story = {
  render: (args) => (
    <div style={{ inlineSize: "16rem" }}>
      <TextField
        {...args}
        label="Project link"
        description="Anyone with the link can view the project."
        type="url"
        defaultValue="https://app.example.com/workspaces/design-systems/projects/culmen/releases/2026-12"
      />
    </div>
  ),
};

export const ContactForm: Story = {
  render: (args) => (
    <form
      style={{ display: "grid", gap: "var(--culmen-space-4)", inlineSize: "20rem" }}
      onSubmit={(event) => event.preventDefault()}
    >
      <TextField
        {...args}
        label="Name"
        description="As it appears on your invoice."
        type="text"
        autoComplete="name"
        required
        defaultValue="Ada Lovelace"
      />
      <TextField {...args} required />
      <TextField
        {...args}
        label="Subject"
        description="A few words are enough."
        type="text"
        required
        invalid
        error="Add a subject so we can route your message."
      />
      <div style={{ display: "flex", justifyContent: "end" }}>
        <Button type="submit">Send message</Button>
      </div>
    </form>
  ),
};
