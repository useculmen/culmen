import "@culmen/css/time-field.css";
import spec from "@culmen/core/specs/time-field";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TimeField } from "./time-field.tsx";

const meta = {
  title: "Components/Forms/TimeField",
  component: TimeField,
  parameters: { spec },
  args: { label: "Meeting time", locale: "en-US", defaultValue: "14:30" },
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

export const Invalid: Story = {
  args: {
    defaultValue: "07:15",
    min: "09:00",
    max: "17:30",
    invalid: true,
    error: "Enter a time between 9:00 AM and 5:30 PM.",
  },
};
