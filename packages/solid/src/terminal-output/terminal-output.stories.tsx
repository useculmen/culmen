import "@culmen/css/stack.css";
import "@culmen/css/terminal-output.css";
import spec from "@culmen/core/specs/terminal-output";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { createReplay, ReplayButton } from "../story-support/replay.tsx";
import { TerminalOutput } from "./terminal-output.tsx";

const escape = String.fromCharCode(27);
const paint = (codes: string, text: string) => `${escape}[${codes}m${text}${escape}[0m`;

const meta = {
  title: "Components/Data display/TerminalOutput",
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

const install = [
  `${paint("2", "$ tsc -p tsconfig.build.json")}`,
  `${paint("31", "src/upload.ts(12,9): error TS2322:")}`,
  `${paint("31", "  Type 'string' is not assignable to type 'number'.")}`,
  `${paint("33", "Retrying with the previous lockfile, which resolves the same versions")}`,
  ...Array.from({ length: 36 }, (_, index) => `built package ${index + 1} of 36`),
  `${paint("1;32", "DONE")} in 4.2 s`,
].join("\n");

export const NumberedAndMarked: Story = {
  args: {
    command: "pnpm build",
    status: "failed",
    statusLabel: "Exit 2",
    lineNumbers: true,
    markedLines: [2, 3],
    foldAfter: 6,
    output: install,
  },
};

export const Following: Story = {
  args: { command: "pnpm build", follow: true, lineNumbers: true, output: install },
  render: (args) => {
    const replay = createReplay(args.output, 80);
    return (
      <Stack gap="3" style={{ "inline-size": "24rem" }}>
        <ReplayButton replay={replay}>Replay the output</ReplayButton>
        <TerminalOutput
          {...args}
          status={replay.streaming() ? "running" : "succeeded"}
          output={replay.text()}
        />
      </Stack>
    );
  },
};
