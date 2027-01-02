import "@culmen/css/stack.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/undo-deadline.css";
import { chatWidth } from "@culmen/conformance/samples/chat-width";
import { undoGroups, undoNow, undoSamples } from "@culmen/conformance/samples/undo-deadline";
import spec from "@culmen/core/specs/undo-deadline";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { UndoDeadline } from "./undo-deadline.tsx";

const now = () => undoNow;

const meta = {
  title: "Components/Agents/UndoDeadline",
  component: UndoDeadline,
  parameters: { spec },
  args: {
    "aria-label": "Refund of order 1042",
    until: undoNow + 28 * 60_000,
    now,
    onUndo: fn(),
  },
} satisfies Meta<typeof UndoDeadline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const EveryState: Story = {
  render: () => (
    <Stack gap="3" style={{ "inline-size": chatWidth }}>
      <For each={undoSamples}>
        {(sample) => <UndoDeadline aria-label="Refund" {...sample} now={now} />}
      </For>
    </Stack>
  ),
};

export const MoreTime: Story = {
  args: { until: undoNow + 45_000, description: "The email goes out then.", onExtend: fn() },
};

export const AfterToolCall: Story = {
  render: (args) => (
    <Stack gap="2" style={{ "inline-size": chatWidth }}>
      <ToolCall tool="refund_order" status="done">
        order: 1042, amount: $42.00
      </ToolCall>
      <UndoDeadline {...args} />
    </Stack>
  ),
};

export const SeveralAtOnce: Story = {
  render: () => (
    <Stack gap="3" style={{ "inline-size": chatWidth }}>
      <For each={undoGroups}>
        {(group) => <UndoDeadline aria-label="Emails to 3 customers" {...group} now={now} />}
      </For>
    </Stack>
  ),
};
