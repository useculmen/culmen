import "@culmen/css/date-time-field.css";
import spec from "@culmen/core/specs/date-time-field";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { DateTimeField } from "./date-time-field.tsx";

const meta = {
  title: "Components/Forms/DateTimeField",
  component: DateTimeField,
  parameters: { spec },
  args: {
    label: "Starts",
    description: "Shown in New York time.",
    timeZone: "America/New_York",
    locale: "en-US",
    today: "2026-10-09",
    defaultMonth: "2026-10",
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem", "max-inline-size": "100%" }}>
      <DateTimeField {...args} />
    </div>
  ),
} satisfies Meta<typeof DateTimeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithValue: Story = {
  args: { defaultValue: "2026-10-14T13:30:00.000Z", clearable: true },
};

export const BrowserTimeZone: Story = {
  args: {
    description: "In your local time.",
    timeZone: undefined,
    name: "start",
    defaultValue: "2026-10-14T13:30:00.000Z",
  },
};

export const TimeThatComesTwice: Story = {
  args: { defaultValue: "2026-11-01T05:30:00.000Z" },
};

export const OutsideLimits: Story = {
  args: {
    label: "Maintenance starts",
    description: "Between 10 PM on October 14 and 2 AM the next day.",
    min: "2026-10-15T02:00:00.000Z",
    max: "2026-10-15T06:00:00.000Z",
    defaultValue: "2026-10-15T01:00:00.000Z",
  },
};

export const Sizes: Story = {
  args: { defaultValue: "2026-10-14T13:30:00.000Z", description: undefined, clearable: true },
  render: (args) => (
    <div
      style={{ display: "grid", gap: "1rem", "inline-size": "22rem", "max-inline-size": "100%" }}
    >
      <For each={spec.props.size.type}>
        {(size) => <DateTimeField {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose when it starts." },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "2026-10-14T13:30:00.000Z" },
};
