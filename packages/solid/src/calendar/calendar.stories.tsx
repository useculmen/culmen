import "@culmen/css/button.css";
import "@culmen/css/calendar.css";
import spec from "@culmen/core/specs/calendar";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { Calendar, type CalendarProps } from "./calendar.tsx";

const meta = {
  title: "Components/Forms/Calendar",
  component: Calendar,
  parameters: { spec },
  decorators: [withIcons],
  args: {
    mode: "single",
    defaultMonth: "2026-10",
    defaultValue: "2026-10-14",
    today: "2026-10-09",
    locale: "en-US",
    unavailable: ["2026-10-20"],
  },
  render: (args: CalendarProps) => <Calendar {...args} />,
} satisfies Meta<typeof Calendar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Range: Story = {
  args: { mode: "range", months: 2, defaultValue: ["2026-10-28", "2026-11-03"] },
};
