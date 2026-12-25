import "@culmen/css/period-picker.css";
import spec from "@culmen/core/specs/period-picker";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { PeriodPicker } from "./period-picker.tsx";

const meta = {
  title: "Components/Forms/PeriodPicker",
  component: PeriodPicker,
  parameters: { spec },
  args: {
    label: "Report month",
    description: "Type it, such as December 2026, or pick it.",
    today: "2026-10-09",
    locale: "en-US",
  },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "min(20rem, calc(100vw - 2rem))" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PeriodPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Month: Story = {
  parameters: { ready: ".culmen-popover:not([data-starting-style]) [role=gridcell]" },
  args: { defaultValue: "2026-08", min: "2026-03", defaultOpen: true, clearable: true },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "17rem" }}>
        <Story />
      </div>
    ),
  ],
};

export const Quarter: Story = {
  parameters: { ready: ".culmen-popover:not([data-starting-style]) [role=gridcell]" },
  args: {
    unit: "quarter",
    label: "Quarter",
    description: "Reports start in the first quarter of 2025.",
    defaultValue: "2026-Q2",
    min: "2025-Q1",
    defaultOpen: true,
    presets: [
      { label: "This quarter", value: "2026-Q4" },
      { label: "Last quarter", value: "2026-Q3" },
      { label: "A year ago", value: "2025-Q4" },
    ],
  },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "14rem" }}>
        <Story />
      </div>
    ),
  ],
};

export const Year: Story = {
  parameters: { ready: ".culmen-popover:not([data-starting-style]) [role=gridcell]" },
  args: {
    unit: "year",
    label: "Tax year",
    description: "Pick a year up to this one.",
    defaultValue: "2025",
    max: "2026",
    defaultOpen: true,
  },
  decorators: [
    (Story) => (
      <div style={{ paddingBlockEnd: "17rem" }}>
        <Story />
      </div>
    ),
  ],
};

export const Sizes: Story = {
  args: { defaultValue: "2026-08", clearable: true },
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      {spec.props.size.type.map((size) => (
        <PeriodPicker key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose the month of the report." },
};

export const Disabled: Story = { args: { disabled: true, defaultValue: "2026-08" } };
