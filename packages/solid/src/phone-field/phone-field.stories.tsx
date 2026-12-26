import "@culmen/css/phone-field.css";
import spec from "@culmen/core/specs/phone-field";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { PhoneField } from "./phone-field.tsx";

const meta = {
  title: "Components/Forms/PhoneField",
  component: PhoneField,
  parameters: { spec },
  args: {
    label: "Phone number",
    description: "We only call about your order.",
    numbers: () => import("libphonenumber-js/min"),
    defaultCountry: "US",
  },
  decorators: [
    (Story) => <div style={{ "inline-size": "min(20rem, calc(100vw - 2rem))" }}>{Story()}</div>,
  ],
} satisfies Meta<typeof PhoneField>;

export default meta;

type Story = StoryObj<typeof meta>;

const loaded = '.culmen-phone-field__country[aria-label*="+"]';

export const Playground: Story = {};

export const Filled: Story = {
  parameters: { ready: loaded },
  args: { defaultValue: "+442079460958" },
};

export const NoCountry: Story = { args: { defaultCountry: null } };

export const Sizes: Story = {
  parameters: { ready: loaded },
  args: { defaultValue: "+14155552671" },
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <PhoneField {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Invalid: Story = {
  parameters: { ready: loaded },
  args: {
    invalid: true,
    required: true,
    defaultValue: "+1415555",
    error: "This number is too short for United States.",
  },
};

export const Disabled: Story = {
  parameters: { ready: loaded },
  args: { disabled: true, defaultValue: "+14155552671" },
};
