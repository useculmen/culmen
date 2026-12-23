import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-range-picker.css";
import spec from "@culmen/core/specs/date-range-picker";
import { lastDays } from "@culmen/core";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { DateRangePicker } from "./date-range-picker.tsx";

const meta = {
  title: "Components/Forms/DateRangePicker",
  component: DateRangePicker,
  parameters: { spec },
  args: {
    label: "Stay",
    description: "Type each date as MM/DD/YYYY or pick them.",
    defaultMonth: "2026-10",
    today: "2026-10-09",
    locale: "en-US",
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem", "max-inline-size": "100%" }}>
      <DateRangePicker {...args} />
    </div>
  ),
} satisfies Meta<typeof DateRangePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Open: Story = {
  args: { defaultValue: ["2026-10-14", "2026-10-22"], defaultOpen: true },
  parameters: { screenshot: { width: 720, height: 520 } },
  decorators: [
    (Story) => (
      <div style={{ "inline-size": "38rem", "padding-block-end": "23rem" }}>{Story()}</div>
    ),
  ],
};

export const Presets: Story = {
  args: {
    label: "Report period",
    defaultValue: lastDays(7, "2026-10-09"),
    presets: [
      { label: "Today", value: lastDays(1, "2026-10-09") },
      { label: "Last 7 days", value: lastDays(7, "2026-10-09") },
      { label: "Last 30 days", value: lastDays(30, "2026-10-09") },
    ],
    clearable: true,
    defaultOpen: true,
  },
  parameters: { screenshot: { width: 860, height: 520 } },
  decorators: [
    (Story) => (
      <div style={{ "inline-size": "min(48rem, 90vi)", "padding-block-end": "23rem" }}>
        <div style={{ "inline-size": "min(22rem, 100%)" }}>{Story()}</div>
      </div>
    ),
  ],
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem", "inline-size": "22rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <DateRangePicker {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose both dates." },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: ["2026-10-14", "2026-10-22"] },
};
