import "@culmen/css/meter.css";
import spec from "@culmen/core/specs/meter";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Meter, type MeterRootProps } from "./meter.tsx";

const Example = (props: MeterRootProps & { label: string }) => (
  <Meter.Root {...props} style={{ "inline-size": "20rem" }}>
    <Meter.Label>{props.label}</Meter.Label>
    <Meter.Value />
    <Meter.Track>
      <Meter.Indicator />
    </Meter.Track>
  </Meter.Root>
);

const meta = {
  title: "Components/Data display/Meter",
  component: Example,
  parameters: { spec },
  args: { label: "Storage used", value: 40 },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const ContextWindow: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1rem" }}>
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
