import "@culmen/css/progress.css";
import spec from "@culmen/core/specs/progress";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Progress } from "./progress.tsx";

const meta = {
  title: "Components/Feedback/Progress",
  component: Progress,
  parameters: { spec },
  args: { label: "Uploading report", value: 40 },
  render: (args) => (
    <div style={{ "inline-size": "20rem" }}>
      <Progress {...args} />
    </div>
  ),
} satisfies Meta<typeof Progress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Determinate: Story = {};

export const Complete: Story = { args: { value: 100 } };
