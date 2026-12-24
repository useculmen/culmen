import "@culmen/css/button.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/toast.css";
import spec from "@culmen/core/specs/toast";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { Toaster, createToaster, undoAction, type ToasterProps } from "./index.ts";

const undo = () => undoAction({ label: "Undo", onAction: () => {} });

function SendMessage(args: ToasterProps) {
  const [queue] = useState(() => createToaster());
  const send = () =>
    queue.success("Message sent", { description: "Delivered to 3 people.", action: undo() });
  return (
    <>
      <Button variant="outline" onClick={send}>
        Send message
      </Button>
      <Toaster {...args} toaster={queue} />
    </>
  );
}

const meta = {
  title: "Components/Overlays/Toast",
  component: Toaster,
  parameters: { spec },
  args: { side: "bottom", align: "end" },
  render: (args) => <SendMessage {...args} />,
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
    action: undo(),
    duration: Infinity,
  });
  return queue;
};

function FullToaster({ height, ...args }: ToasterProps & { height: string }) {
  const [queue] = useState(fill);
  return (
    <div style={{ inlineSize: "24rem", blockSize: height }}>
      <Toaster {...args} toaster={queue} />
    </div>
  );
}

export const Types: Story = {
  args: { side: "top", align: "start" },
  render: (args) => <FullToaster {...args} height="15rem" expanded />,
};

export const Stack: Story = {
  args: { side: "top", align: "start" },
  render: (args) => <FullToaster {...args} height="7rem" />,
};

function SyncFolder(args: ToasterProps) {
  const [queue] = useState(() => createToaster());
  const sync = () => {
    queue.info("Sync started", { description: "12 files are on their way." });
    queue.success("Draft saved", { description: "Only you can see it." });
    queue.error("Upload failed", { description: "The file is larger than 25 MB." });
  };
  return (
    <>
      <Button variant="outline" onClick={sync}>
        Sync the folder
      </Button>
      <Toaster {...args} toaster={queue} />
    </>
  );
}

export const ErrorGoesFirst: Story = {
  render: (args) => <SyncFolder {...args} />,
};
