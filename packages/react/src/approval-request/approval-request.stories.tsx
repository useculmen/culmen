import "@culmen/css/approval-request.css";
import spec from "@culmen/core/specs/approval-request";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ApprovalRequest } from "./approval-request.tsx";
import { chatWidth } from "@culmen/conformance/samples/chat-width";

const meta = {
  title: "Components/Agents/ApprovalRequest",
  component: ApprovalRequest,
  parameters: { spec },
  args: {
    title: "Allow search_docs to run?",
    children: "Searches the public docs for “streaming markdown”. Reads only.",
    onApprove: fn(),
    onDeny: fn(),
    onRevise: fn(),
    onAlwaysAllow: fn(),
  },
  render: (args) => (
    <div style={{ inlineSize: chatWidth }}>
      <ApprovalRequest {...args} />
    </div>
  ),
} satisfies Meta<typeof ApprovalRequest>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LowRisk: Story = {};

export const HighRisk: Story = {
  args: {
    risk: "high",
    undo: "impossible",
    title: "Allow delete_branch to run?",
    children: "Deletes the remote branch feat/tabs, with 3 commits that are on no other branch.",
  },
};

export const ReadFromOutside: Story = {
  args: {
    risk: "high",
    undo: "impossible",
    title: "Allow send_payment to run?",
    children: "Sends 98.70 EUR to Rent-a-Car Ltd, account ending 7890.",
    outsideContent: ["bill-december.pdf", "an email from billing@example.com"],
  },
};

export const TargetChanged: Story = {
  args: {
    targetStatus: "outdated",
    title: "Allow update_order to run?",
    children: "Sets the price of order 1042 to 45.00 EUR.",
  },
};

export const TargetNotChecked: Story = {
  args: {
    targetStatus: "unknown",
    title: "Allow update_order to run?",
    children: "Sets the price of order 1042 to 45.00 EUR.",
  },
};

export const HiddenCharacters: Story = {
  args: {
    risk: "high",
    undo: "impossible",
    title: "Allow run_command to run?",
    children: "Removes the build cache of this project.",
    action: 'rm -rf ./cache "$HOME\u200B/work"\u202E # only old files',
    actionLanguage: "sh",
  },
};

export const LastingChoice: Story = {
  args: {
    title: "Allow run_command to run?",
    children: "Runs the tests of this project.",
    action: "pnpm test",
    actionLanguage: "sh",
    rule: "pnpm test in this project",
    onNeverAllow: fn(),
  },
};

export const Editable: Story = {
  args: {
    risk: "high",
    title: "Allow run_command to run?",
    children: "Removes the build output of this project.",
    action: "rm -rf ./dist",
    actionLanguage: "sh",
    editable: true,
  },
};

export const AgentAnswers: Story = {
  args: {
    title: "Allow git_push to run?",
    children: "Sends 2 commits to the shared repository.",
    action: "git push",
    actionLanguage: "sh",
    rule: "git push in this project",
    options: [
      { id: "main", label: "Push to main", decision: "approve" },
      { id: "branch", label: "Push to a branch", decision: "approve" },
      { id: "always", label: "Always push", decision: "approve", lasting: true },
      { id: "deny", label: "Don't push", decision: "deny" },
    ],
  },
};

export const NotSent: Story = {
  args: { status: "failed", decision: "approve", onRetry: fn() },
};
