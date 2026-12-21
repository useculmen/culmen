import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/input-group.css";
import spec from "@culmen/core/specs/input-group";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { IconButton } from "../icon-button/icon-button.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { InputGroup } from "./input-group.tsx";

const meta = {
  title: "Components/Forms/InputGroup",
  component: InputGroup,
  parameters: { spec },
  args: {
    label: "Website",
    description: "Shown on your public profile.",
    start: "https://",
    end: ".com",
    placeholder: "example",
  },
  decorators: [(Story) => <div style={{ "inline-size": "20rem" }}>{Story()}</div>],
} satisfies Meta<typeof InputGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <InputGroup {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Currency: Story = {
  args: {
    label: "Price",
    description: undefined,
    start: "$",
    end: "USD",
    placeholder: "0.00",
    inputmode: "decimal",
  },
};

export const WithButton: Story = {
  decorators: [withIcons],
  args: {
    label: "Invite link",
    description: undefined,
    start: undefined,
    defaultValue: "culmen.dev/join/4f2a",
    readonly: true,
  },
  render: (args) => (
    <InputGroup
      {...args}
      end={<IconButton size="sm" variant="ghost" icon="copy" aria-label="Copy invite link" />}
    />
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Enter a domain name." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "culmen" } };
