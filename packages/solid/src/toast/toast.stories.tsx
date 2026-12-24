import "@culmen/css/button.css";
import "@culmen/css/toast.css";
import spec from "@culmen/core/specs/toast";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Toaster, createToaster, undoAction, type ToasterProps } from "./toast.tsx";

const meta = {
  title: "Components/Overlays/Toast",
  component: Toaster,
  parameters: { spec },
  args: { side: "bottom", align: "end" },
  render: (args: ToasterProps) => {
    const queue = createToaster();
    return (
      <>
        <button
          class="culmen-button"
          data-variant="outline"
          data-size="md"
          onClick={() =>
            queue.success("Message sent", {
              description: "Delivered to 3 people.",
              action: undoAction({ label: "Undo", onAction: () => {} }),
            })
          }
        >
          Send message
        </button>
        <Toaster {...args} toaster={queue} />
      </>
    );
  },
} satisfies Meta<typeof Toaster>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const fill = () => {
  const queue = createToaster();
  queue.info("Sync paused", { description: "Reconnect to resume.", duration: Infinity });
  queue.error("Upload failed", {
    description: "The file is larger than 25 MB.",
    duration: Infinity,
  });
  queue.success("Message sent", {
    description: "Delivered to 3 people.",
    action: undoAction({ label: "Undo", onAction: () => {} }),
    duration: Infinity,
  });
  return queue;
};

export const Types: Story = {
  args: { side: "top", align: "start" },
  render: (args) => (
    <div style={{ "inline-size": "24rem", "block-size": "15rem" }}>
      <Toaster {...args} toaster={fill()} expanded />
    </div>
  ),
};

export const Stack: Story = {
  args: { side: "top", align: "start" },
  render: (args) => (
    <div style={{ "inline-size": "24rem", "block-size": "7rem" }}>
      <Toaster {...args} toaster={fill()} />
    </div>
  ),
};

export const ErrorGoesFirst: Story = {
  render: (args) => {
    const queue = createToaster();
    return (
      <>
        <button
          class="culmen-button"
          data-variant="outline"
          data-size="md"
          onClick={() => {
            queue.info("Sync started", { description: "12 files are on their way." });
            queue.success("Draft saved", { description: "Only you can see it." });
            queue.error("Upload failed", { description: "The file is larger than 25 MB." });
          }}
        >
          Sync the folder
        </button>
        <Toaster {...args} toaster={queue} />
      </>
    );
  },
};
