import "@culmen/css/progress.css";
import spec from "@culmen/core/specs/progress";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Progress } from "./index.ts";

const meta = {
  title: "Components/Feedback/Progress",
  component: Progress,
  parameters: { spec },
  args: { label: "Uploading report", value: 40 },
  render: (args) => (
    <div style={{ inlineSize: "20rem" }}>
      <Progress {...args} />
    </div>
  ),
} satisfies Meta<typeof Progress>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Determinate: Story = {};

export const Complete: Story = { args: { value: 100 } };

export const Ring: Story = {
  render: () => (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        gap: "1rem",
        inlineSize: "20rem",
        maxInlineSize: "100%",
      }}
    >
      <Progress shape="ring" label="Exporting" />
      <Progress shape="ring" label="Uploading" value={40} />
      <Progress shape="ring" label="Importing" value={100} />
    </div>
  ),
};
