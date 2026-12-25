import "@culmen/css/time.css";
import spec from "@culmen/core/specs/time";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { LocaleProvider } from "../locale/locale.tsx";
import { Time } from "./time.tsx";

const sent = "2027-01-14T09:30:00Z";
const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);

const meta = {
  title: "Components/Data display/Time",
  component: Time,
  parameters: { spec },
  args: { value: sent },
  render: (args) => (
    <p>
      Sent <Time {...args} />
    </p>
  ),
} satisfies Meta<typeof Time>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Formats: Story = {
  render: () => (
    <ul>
      <For each={["date", "date-long", "time", "date-time"] as const}>
        {(format) => (
          <li>
            <Time value={sent} format={format} timeZone="UTC" />
          </li>
        )}
      </For>
    </ul>
  ),
};

export const HowLongAgo: Story = { args: { value: threeDaysAgo, format: "relative" } };

export const German: Story = {
  render: (args) => (
    <LocaleProvider locale="de-DE">
      <p>
        <Time {...args} format="date-long" />
      </p>
    </LocaleProvider>
  ),
};
