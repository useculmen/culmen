import "@culmen/css/meter.css";
import spec from "@culmen/core/specs/meter";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Meter, type MeterProps } from "./meter.tsx";

const Example = (props: MeterProps) => (
  <div style={{ "inline-size": "20rem", "max-inline-size": "100%" }}>
    <Meter {...props} />
  </div>
);

const meta = {
  title: "Components/Data display/Meter",
  component: Meter,
  parameters: { spec },
  args: { label: "Storage used", value: 40 },
  render: (args) => <Example {...args} />,
} satisfies Meta<typeof Meter>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ContextWindow: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1rem", "grid-template-columns": "minmax(0, 20rem)" }}>
      <Example label="Context window" value={31} />
      <Example label="Context window" value={78} tone="warning" />
      <Example label="Context window" value={96} tone="danger" />
    </div>
  ),
};

export const UsageBudget: Story = {
  args: {
    label: "Spent this month",
    value: 18.4,
    max: 50,
    format: { style: "currency", currency: "USD" },
    tone: "success",
  },
};

export const Gauge: Story = {
  render: () => (
    <div
      style={{
        display: "flex",
        "flex-wrap": "wrap",
        "justify-content": "space-between",
        gap: "1rem",
        "inline-size": "20rem",
        "max-inline-size": "100%",
      }}
    >
      <Meter shape="arc" label="Storage used" value={40} />
      <Meter
        shape="arc"
        label="Spent this month"
        value={41.8}
        max={50}
        format={{ style: "currency", currency: "USD" }}
        tone="warning"
      />
    </div>
  ),
};
