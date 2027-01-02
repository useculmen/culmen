import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tool-call-group.css";
import { groupedCalls, toolCallGroupFixture } from "@culmen/conformance/samples/tool-call-group";
import type { GroupedToolCall } from "@culmen/core";
import spec from "@culmen/core/specs/tool-call-group";
import { createSignal, For, onCleanup, Show, type Accessor } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
import { chatWidth } from "../story-support/chat-width.ts";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group.tsx";

const draw = (call: Accessor<GroupedToolCall>) => (
  <ToolCall tool={call().tool} status={call().status}>
    path: src/upload.ts
  </ToolCall>
);

const meta = {
  title: "Components/Agents/ToolCallGroup",
  component: ToolCallGroup,
  parameters: { spec },
  args: { ...toolCallGroupFixture, children: draw },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <ToolCallGroup {...args} />
    </Stack>
  ),
} satisfies Meta<typeof ToolCallGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Folded: Story = {};

const six = groupedCalls("done", "done", "done", "done", "done", "done");

export const Opened: Story = { args: { calls: six, defaultOpen: true } };

const states = [
  groupedCalls("done", "done", "running"),
  groupedCalls("done", "running", "running", "running"),
  groupedCalls("done", "done", "preparing"),
  groupedCalls("done", "done", "done", "failed", "done"),
  groupedCalls("done", "denied", "canceled", "canceled"),
  groupedCalls("done", "failed", "waiting"),
];

export const GroupStates: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": chatWidth }}>
      <For each={states}>{(calls) => <ToolCallGroup calls={calls}>{draw}</ToolCallGroup>}</For>
    </Stack>
  ),
};

export const WaitingForAPerson: Story = {
  render: () => (
    <Stack style={{ "inline-size": chatWidth }}>
      <ToolCallGroup calls={groupedCalls("done", "done", "done", "waiting")}>
        {(call) => (
          <Show when={call().status === "waiting"} fallback={draw(call)}>
            <ApprovalRequest
              title={`Allow ${call().tool} to run?`}
              onApprove={() => {}}
              onDeny={() => {}}
            >
              Runs the tests of the upload client.
            </ApprovalRequest>
          </Show>
        )}
      </ToolCallGroup>
    </Stack>
  ),
};

export const LiveRun: Story = {
  render: () => {
    const [step, setStep] = createSignal(six.length * 2);
    let timer: ReturnType<typeof setInterval> | undefined;
    onCleanup(() => clearInterval(timer));
    const run = () => {
      clearInterval(timer);
      setStep(1);
      timer = setInterval(() => {
        if (setStep((now) => now + 1) >= six.length * 2) clearInterval(timer);
      }, 700);
    };
    const calls = () =>
      six.slice(0, Math.ceil(step() / 2)).map((call, index) => ({
        ...call,
        status: index * 2 + 2 <= step() ? ("done" as const) : ("running" as const),
      }));
    return (
      <Stack gap="4" align="start" style={{ "inline-size": chatWidth }}>
        <Button variant="outline" onClick={run}>
          Run the tools
        </Button>
        <Stack style={{ "inline-size": "100%" }}>
          <ToolCallGroup calls={calls()} duration={4.2}>
            {draw}
          </ToolCallGroup>
        </Stack>
      </Stack>
    );
  },
};
