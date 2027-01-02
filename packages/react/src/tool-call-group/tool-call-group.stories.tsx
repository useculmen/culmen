import "@culmen/css/approval-request.css";
import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import "@culmen/css/tool-call.css";
import "@culmen/css/tool-call-group.css";
import { groupedCalls, toolCallGroupFixture } from "@culmen/conformance/samples/tool-call-group";
import type { GroupedToolCall } from "@culmen/core";
import spec from "@culmen/core/specs/tool-call-group";
import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApprovalRequest } from "../approval-request/approval-request.tsx";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group.tsx";

const draw = (call: GroupedToolCall) => (
  <ToolCall tool={call.tool} status={call.status}>
    path: src/upload.ts
  </ToolCall>
);

const meta = {
  title: "Components/Agents/ToolCallGroup",
  component: ToolCallGroup,
  parameters: { spec },
  args: { ...toolCallGroupFixture, children: draw },
  render: (args) => (
    <Stack style={{ inlineSize: chatWidth }}>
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
    <Stack gap="4" style={{ inlineSize: chatWidth }}>
      {states.map((calls, index) => (
        <ToolCallGroup key={index} calls={calls}>
          {draw}
        </ToolCallGroup>
      ))}
    </Stack>
  ),
};

export const WaitingForAPerson: Story = {
  render: () => (
    <Stack style={{ inlineSize: chatWidth }}>
      <ToolCallGroup calls={groupedCalls("done", "done", "done", "waiting")}>
        {(call) =>
          call.status === "waiting" ? (
            <ApprovalRequest
              title={`Allow ${call.tool} to run?`}
              onApprove={() => {}}
              onDeny={() => {}}
            >
              Runs the tests of the upload client.
            </ApprovalRequest>
          ) : (
            draw(call)
          )
        }
      </ToolCallGroup>
    </Stack>
  ),
};

export const LiveRun: Story = {
  render: () => {
    const last = six.length * 2;
    const [step, setStep] = useState(last);
    const timer = useRef<ReturnType<typeof setInterval>>(undefined);
    useEffect(() => () => clearInterval(timer.current), []);
    const run = () => {
      clearInterval(timer.current);
      setStep(1);
      let next = 1;
      timer.current = setInterval(() => {
        next += 1;
        setStep(next);
        if (next >= last) clearInterval(timer.current);
      }, 700);
    };
    const calls = six.slice(0, Math.ceil(step / 2)).map((call, index) => ({
      ...call,
      status: index * 2 + 2 <= step ? ("done" as const) : ("running" as const),
    }));
    return (
      <Stack gap="4" align="start" style={{ inlineSize: chatWidth }}>
        <Button variant="outline" onClick={run}>
          Run the tools
        </Button>
        <Stack style={{ inlineSize: "100%" }}>
          <ToolCallGroup calls={calls} duration={4.2}>
            {draw}
          </ToolCallGroup>
        </Stack>
      </Stack>
    );
  },
};
