import "@culmen/css/button.css";
import "@culmen/css/log-viewer.css";
import { buildLog, logLines, logStep, longLog, serverLog } from "@culmen/conformance/samples/log";
import spec from "@culmen/core/specs/log-viewer";
import { createSignal, onCleanup } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { LogViewer } from "./log-viewer.tsx";

const meta = {
  title: "Components/Data display/LogViewer",
  component: LogViewer,
  parameters: { spec, screenshot: { width: 960, height: 640 }, phoneHeight: 640 },
  args: {
    "aria-label": "Shop server",
    lines: serverLog,
    timeZone: "UTC",
    style: { "inline-size": "min(60rem, 100vw - 2rem)" },
  },
} satisfies Meta<typeof LogViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Searched: Story = { args: { defaultQuery: "invoice" } };

export const Filtered: Story = {
  args: { defaultFilters: [{ key: "level", operator: "is", values: ["warn", "error"] }] },
};

export const TextOnly: Story = {
  args: {
    "aria-label": "Build",
    lines: buildLog,
    style: {
      "inline-size": "min(60rem, 100vw - 2rem)",
      "--culmen-log-viewer-block-size": "16rem",
    },
  },
};

export const NothingLeft: Story = { args: { defaultQuery: "refund", defaultMatchesOnly: true } };

export const FiftyThousandLines: Story = { args: { lines: longLog } };

export const Live: Story = {
  args: { live: true },
  render: (args) => {
    const [lines, setLines] = createSignal(args.lines);
    const [isRunning, setRunning] = createSignal(false);
    let timer: ReturnType<typeof setInterval> | undefined;
    let next = args.lines.length;
    const add = () => {
      const added = logLines(next, logStep.lines);
      next += logStep.lines;
      setLines((shown) => [...shown, ...added].slice(-logStep.most));
    };
    const toggle = () => {
      clearInterval(timer);
      if (!isRunning()) timer = setInterval(add, logStep.every);
      setRunning(!isRunning());
    };
    onCleanup(() => clearInterval(timer));
    return (
      <LogViewer
        {...args}
        lines={lines()}
        actions={
          <Button variant="outline" size="sm" onClick={toggle}>
            {isRunning() ? "Stop the server" : "Start the server"}
          </Button>
        }
      />
    );
  },
};
