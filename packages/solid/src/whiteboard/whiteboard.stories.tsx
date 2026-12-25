import "@culmen/css/whiteboard.css";
import { launchBoard, signUpBoard } from "@culmen/conformance/samples/whiteboard";
import spec from "@culmen/core/specs/whiteboard";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Whiteboard } from "./whiteboard.tsx";

const meta = {
  title: "Components/Data display/Whiteboard",
  component: Whiteboard,
  parameters: { spec, layout: "fullscreen", screenshot: { width: 1024, height: 520 } },
  args: { "aria-label": "Release retrospective", defaultBoard: launchBoard },
  render: (args) => (
    <div style={{ "block-size": "30rem" }}>
      <Whiteboard {...args} />
    </div>
  ),
} satisfies Meta<typeof Whiteboard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = { parameters: { phoneHeight: 520 } };

export const Selected: Story = { args: { defaultSelection: ["plan", "ready"] } };

export const ReadOnly: Story = { args: { readOnly: true } };

export const StartEmpty: Story = {
  args: { defaultBoard: { version: 1, objects: [] } },
};

export const WithConnectors: Story = {
  args: {
    "aria-label": "Sign-up flow",
    defaultBoard: signUpBoard,
    defaultSelection: ["known-form"],
  },
};
