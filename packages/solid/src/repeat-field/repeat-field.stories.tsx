import "@culmen/css/repeat-field.css";
import spec from "@culmen/core/specs/repeat-field";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { RepeatField } from "./repeat-field.tsx";

const meta = {
  title: "Components/Forms/RepeatField",
  component: RepeatField,
  parameters: { spec },
  args: {
    label: "Repeats",
    start: "2027-03-09T10:00",
    timeZone: "Europe/Berlin",
    locale: "en-US",
  },
  decorators: [
    (Story) => <div style={{ "inline-size": "min(24rem, calc(100vw - 2rem))" }}>{Story()}</div>,
  ],
} satisfies Meta<typeof RepeatField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Weekly: Story = {
  args: { defaultValue: "FREQ=WEEKLY;INTERVAL=2;UNTIL=20270630T215959Z" },
};

export const Monthly: Story = {
  args: { defaultValue: "FREQ=MONTHLY;BYDAY=2TU;COUNT=12" },
};

export const Yearly: Story = { args: { defaultValue: "FREQ=YEARLY" } };

export const Custom: Story = {
  args: {
    defaultValue: "FREQ=MONTHLY;BYDAY=-2MO",
    description: "The rule came from another calendar.",
  },
};

export const Sizes: Story = {
  args: { defaultValue: "FREQ=WEEKLY;BYDAY=TU,TH" },
  parameters: { screenshot: { width: 416, height: 1080 } },
  render: (args) => (
    <div style={{ display: "grid", gap: "2rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <RepeatField {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Invalid: Story = {
  args: { invalid: true, required: true, error: "Choose how often the report is sent." },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "FREQ=WEEKLY;INTERVAL=2" },
};
