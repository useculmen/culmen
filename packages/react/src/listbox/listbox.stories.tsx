import "@culmen/css/listbox.css";
import spec from "@culmen/core/specs/listbox";
import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Listbox } from "./listbox.tsx";

const meta = {
  title: "Components/Forms/Listbox",
  component: Listbox,
  parameters: { spec },
  args: {
    label: "Time zone",
    description: "Used for reminders and due dates.",
    items: [
      { value: "utc", label: "UTC" },
      { value: "cet", label: "Amsterdam" },
      { value: "ist", label: "Kolkata" },
      { value: "jst", label: "Tokyo", disabled: true },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "20rem" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Listbox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Selected: Story = { args: { defaultValue: "ist" } };

export const Multiple: Story = {
  render: () => (
    <Listbox
      multiple
      label="Email me about"
      defaultValue={["mentions", "billing"]}
      items={[
        { value: "comments", label: "Comments", group: "Activity" },
        { value: "mentions", label: "Mentions", group: "Activity" },
        { value: "sign-ins", label: "New sign-ins", group: "Account" },
        { value: "billing", label: "Billing", group: "Account" },
      ]}
    />
  ),
};

export const Scrolling: Story = {
  render: () => (
    <Listbox
      label="Week"
      defaultValue="Week 20"
      items={Array.from({ length: 52 }, (_, index) => `Week ${index + 1}`)}
      style={{ "--culmen-listbox-max-height": "12rem" } as CSSProperties}
    />
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose a time zone." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "utc" } };
