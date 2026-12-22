import "@culmen/css/segmented-bar.css";
import spec from "@culmen/core/specs/segmented-bar";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { SegmentedBar } from "./segmented-bar.tsx";

const meta = {
  title: "Components/Data display/SegmentedBar",
  component: SegmentedBar,
  parameters: { spec },
  args: {
    "aria-label": "Storage by file type",
    format: { style: "unit", unit: "gigabyte" },
    segments: [
      { label: "Images", value: 40 },
      { label: "Documents", value: 25 },
      { label: "Video", value: 10 },
    ],
  },
  render: (args) => (
    <div style={{ "inline-size": "22rem" }}>
      <SegmentedBar {...args} />
    </div>
  ),
} satisfies Meta<typeof SegmentedBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { max: 100, remainderLabel: "Free" } };

export const SixParts: Story = {
  args: {
    "aria-label": "Visits by source",
    format: { style: "percent" },
    segments: [
      { label: "Search", value: 0.42 },
      { label: "Direct", value: 0.24 },
      { label: "Social", value: 0.14 },
      { label: "Email", value: 0.1 },
      { label: "Referral", value: 0.06 },
      { label: "Other", value: 0.04 },
    ],
  },
};

export const Small: Story = { args: { ...Playground.args, size: "sm" } };
