import "@culmen/css/funnel.css";
import spec from "@culmen/core/specs/funnel";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Funnel } from "./funnel.tsx";

const meta = {
  title: "Components/Data display/Funnel",
  component: Funnel,
  parameters: { spec },
  args: {
    "aria-label": "Signup",
    steps: [
      { label: "Visited", value: 12000 },
      { label: "Signed up", value: 4500 },
      { label: "Started a trial", value: 2100 },
      { label: "Paid", value: 900 },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "min(24rem, calc(100vw - 2rem))" }}>
      <Funnel {...args} />
    </div>
  ),
} satisfies Meta<typeof Funnel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ZeroAndGrowth: Story = {
  args: {
    "aria-label": "Referrals",
    steps: [
      { label: "Invites sent", value: 40 },
      { label: "Links opened", value: 65 },
      { label: "Accounts made", value: 0 },
      { label: "Plans bought", value: 3 },
    ],
  },
};

export const Money: Story = {
  args: {
    "aria-label": "Sales pipeline",
    format: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
    steps: [
      { label: "Qualified", value: 480000 },
      { label: "Proposed", value: 215000 },
      { label: "Won", value: 96000 },
    ],
  },
};
