import "@culmen/css/terminal-output.css";
import spec from "@culmen/core/specs/terminal-output";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { TerminalOutput } from "./terminal-output.tsx";

const escape = String.fromCharCode(27);
const paint = (codes: string, text: string) => `${escape}[${codes}m${text}${escape}[0m`;

const meta = {
  title: "Agentic/TerminalOutput",
  component: TerminalOutput,
  parameters: { spec },
  args: {
    command: "pnpm test",
    output: [
      `${paint("1;32", "PASS")} src/retry.test.ts ${paint("2", "(41 ms)")}`,
      `${paint("1;32", "PASS")} src/upload.test.ts ${paint("2", "(212 ms)")}`,
      "",
      `Tests  ${paint("32", "128 passed")} (128)`,
    ].join("\n"),
  },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <TerminalOutput {...args} />
    </div>
  ),
} satisfies Meta<typeof TerminalOutput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Failed: Story = {
  args: {
    status: "failed",
    statusLabel: "Exit 1",
    output: [
      `${paint("1;31", "FAIL")} src/upload.test.ts ${paint("2", "(1.2 s)")}`,
      `  ${paint("31", "AssertionError")}: expected the upload to retry three times, but it retried once`,
      "",
      `Tests  ${paint("31", "3 failed")} | ${paint("32", "125 passed")} (128)`,
    ].join("\n"),
  },
};

export const RunningAndWrapped: Story = {
  args: {
    status: "running",
    wrap: true,
    command: "pnpm install --frozen-lockfile",
    output: `${paint("33", "WARN")} 2 deprecated subdependencies found, which will be removed in the next major version\nProgress: resolved 812, reused 790, downloaded 4`,
  },
};
