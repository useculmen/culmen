import "@culmen/css/progress.css";
import spec from "@culmen/core/specs/progress";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Progress } from "./progress.tsx";

const meta = {
  title: "Components/Feedback/Progress",
  component: Progress.Root,
  parameters: { spec },
  args: { value: 40 },
  render: (args) => (
    <div style={{ "inline-size": "20rem" }}>
      <Progress.Root {...args}>
        <Progress.Label>Uploading report</Progress.Label>
        <Progress.Value />
        <Progress.Track>
          <Progress.Indicator />
        </Progress.Track>
      </Progress.Root>
    </div>
  ),
} satisfies Meta<typeof Progress.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Determinate: Story = {};

export const Complete: Story = { args: { value: 100 } };
