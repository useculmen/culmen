import "@culmen/css/stack.css";
import "@culmen/css/time-field.css";
import spec from "@culmen/core/specs/time-field";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { TimeField } from "./time-field.tsx";

const meta = {
  title: "Components/Forms/TimeField",
  component: TimeField,
  parameters: { spec },
  args: { label: "Meeting time", locale: "en-US", defaultValue: "14:30", onValueChange: fn() },
} satisfies Meta<typeof TimeField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Empty: Story = {
  args: { defaultValue: null, description: "In your local time.", required: true },
};

export const TwentyFourHourWithSeconds: Story = {
  args: { hourCycle: 24, granularity: "second", defaultValue: "18:45:10" },
};

export const Sizes: Story = {
  render: (args) => (
    <Stack gap="4" style={{ "inline-size": "14rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <TimeField {...args} size={size} label={size} />}
      </For>
    </Stack>
  ),
};

export const Disabled: Story = { args: { disabled: true } };

export const Invalid: Story = {
  args: {
    defaultValue: "07:15",
    min: "09:00",
    max: "17:30",
    invalid: true,
    error: "Enter a time between 9:00 AM and 5:30 PM.",
  },
};

export const OpeningHours: Story = {
  render: (args) => (
    <Stack direction="row" gap="4" wrap style={{ "inline-size": "22rem" }}>
      <TimeField {...args} label="Opens" defaultValue="09:00" description="Local time." />
      <TimeField {...args} label="Closes" defaultValue="17:30" description="Local time." />
    </Stack>
  ),
};
