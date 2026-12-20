import "@culmen/css/live-region.css";
import "@culmen/css/button.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/live-region";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Stack } from "../stack/stack.tsx";
import { LiveRegion } from "./live-region.tsx";

const meta = {
  title: "Foundations/LiveRegion",
  component: LiveRegion,
  parameters: { spec },
  render: (args) => {
    const [saves, setSaves] = createSignal(0);
    return (
      <>
        <Button onClick={() => setSaves((count) => count + 1)}>Save</Button>
        <LiveRegion {...args}>{saves() > 0 ? `Saved ${saves()} times` : ""}</LiveRegion>
      </>
    );
  },
} satisfies Meta<typeof LiveRegion>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AnnouncesASave: Story = {};

export const AssertiveFailure: Story = {
  args: { politeness: "assertive" },
  render: (args) => {
    const [failed, setFailed] = createSignal(false);
    return (
      <Stack gap="2" align="start">
        <Button variant="outline" onClick={() => setFailed(true)}>
          Upload
        </Button>
        <LiveRegion {...args}>{failed() ? "Upload failed. Check your connection." : ""}</LiveRegion>
      </Stack>
    );
  },
};
