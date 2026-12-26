import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import spec from "@culmen/core/specs/text-field";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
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
      <For each={spec.props.size.type}>
        {(size) => <TextField {...args} size={size} label={size} />}
      </For>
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
    autocomplete: "off",
    groups: 4,
    defaultValue: "DE89370400440532013000",
  },
};

export const LongValue: Story = {
  render: (args) => (
    <div style={{ "inline-size": "16rem" }}>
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
    <Stack
      as="form"
      gap="4"
      style={{ "inline-size": "20rem" }}
      onSubmit={(e) => e.preventDefault()}
    >
      <TextField
        {...args}
        label="Name"
        description="As it appears on your invoice."
        type="text"
        autocomplete="name"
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
      <Stack direction="row" justify="end">
        <Button type="submit">Send message</Button>
      </Stack>
    </Stack>
  ),
};
