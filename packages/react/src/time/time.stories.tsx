import "@culmen/css/time.css";
import spec from "@culmen/core/specs/time";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
      {(["date", "date-long", "time", "date-time"] as const).map((format) => (
        <li key={format}>
          <Time value={sent} format={format} timeZone="UTC" />
        </li>
      ))}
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
