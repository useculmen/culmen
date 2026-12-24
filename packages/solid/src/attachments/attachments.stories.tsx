import "@culmen/css/attachments.css";
import "@culmen/css/button.css";
import "@culmen/css/dialog.css";
import "@culmen/css/media-viewer.css";
import "@culmen/css/message.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/attachments";
import type { Attachment } from "@culmen/core";
import { createSignal } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Dialog } from "../dialog/dialog.tsx";
import { MediaViewer } from "../media-viewer/media-viewer.tsx";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { chartPicture, landscapePicture } from "../story-support/pictures.ts";
import { Attachments } from "./attachments.tsx";
import { chatWidth } from "../story-support/chat-width.ts";

const ready: Attachment[] = [
  { id: "trace", name: "upload-trace.log", size: 48_200, type: "text/plain" },
  { id: "retry", name: "retry.ts", size: 3_100, type: "text/x-typescript" },
  { id: "chart", name: "retry-chart.png", size: 1_240_000, type: "image/png" },
];

const uploading: Attachment = {
  id: "brief",
  name: "design-brief.pdf",
  size: 2_400_000,
  type: "application/pdf",
  status: "uploading",
  progress: 0.4,
};

const failed: Attachment = {
  id: "recording",
  name: "screen-recording.mov",
  size: 84_000_000,
  type: "video/quicktime",
  status: "failed",
  error: "Larger than the 50 MB limit",
};

const meta = {
  title: "Components/Conversation/Attachments",
  component: Attachments,
  parameters: { spec },
  args: { attachments: ready, onRemove: fn() },
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <Attachments {...args} />
    </Stack>
  ),
} satisfies Meta<typeof Attachments>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Ready: Story = {};

export const Images: Story = {
  args: {
    attachments: [
      {
        id: "ridge",
        name: "ridge-at-noon.jpg",
        size: 1_240_000,
        type: "image/jpeg",
        preview: landscapePicture,
      },
      {
        id: "chart",
        name: "retries-by-day.png",
        size: 84_000,
        type: "image/png",
        status: "uploading",
        progress: 0.6,
        preview: chartPicture,
      },
      ready[0]!,
    ],
  },
};

export const Uploading: Story = { args: { attachments: [uploading] } };

export const Failed: Story = { args: { attachments: [failed] } };

export const Mixed: Story = { args: { attachments: [ready[0]!, uploading, failed] } };

export const LongNames: Story = {
  args: {
    attachments: [
      {
        id: "report",
        name: "2026-q4-upload-reliability-report-final-reviewed-by-platform-team.pdf",
        size: 5_600_000,
        type: "application/pdf",
      },
      {
        id: "export",
        name: "conversation-export-with-every-retry-attempt-and-its-response-headers.json",
        size: 912_000,
        type: "application/json",
        status: "uploading",
        progress: 0.75,
      },
    ],
  },
};

export const ManyFiles: Story = {
  args: {
    attachments: [
      ...ready,
      { id: "test", name: "retry.test.ts", size: 6_400, type: "text/x-typescript" },
      { id: "readme", name: "README.md", size: 2_050, type: "text/markdown" },
      { id: "config", name: "vite.config.ts", size: 890, type: "text/x-typescript" },
      { id: "data", name: "failures.csv", size: 31_000, type: "text/csv" },
      { id: "env", name: "package.json", size: 1_400, type: "application/json" },
    ],
  },
};

export const WithoutRemove: Story = {
  render: (args) => (
    <Stack style={{ "inline-size": chatWidth }}>
      <Attachments attachments={args.attachments} />
    </Stack>
  ),
};

export const Disabled: Story = { args: { disabled: true } };

export const FinishAnUpload: Story = {
  render: (args) => {
    const [files, setFiles] = createSignal<readonly Attachment[]>([ready[0]!, uploading]);
    const finish = (status: "ready" | "failed") =>
      setFiles((current) =>
        current.map((file) =>
          file.status === "uploading"
            ? {
                ...file,
                status,
                ...(status === "failed" ? { error: "The connection dropped" } : {}),
              }
            : file,
        ),
      );
    return (
      <Stack gap="3" align="start" style={{ "inline-size": chatWidth }}>
        <Stack direction="row" gap="2">
          <Button variant="outline" size="sm" onClick={() => finish("ready")}>
            Finish the upload
          </Button>
          <Button variant="outline" size="sm" onClick={() => finish("failed")}>
            Fail the upload
          </Button>
        </Stack>
        <Attachments
          {...args}
          attachments={files()}
          onRemove={(id, details) => {
            setFiles((current) => current.filter((file) => file.id !== id));
            args.onRemove?.(id, details);
          }}
        />
      </Stack>
    );
  },
};

const pictures = [
  { id: "ridge", name: "ridge-at-noon.jpg", alt: "A sun over green hills", src: landscapePicture },
  {
    id: "chart",
    name: "retries-by-day.png",
    alt: "Retries rise over four days",
    src: chartPicture,
  },
];

export const InAMessage: Story = {
  render: () => {
    const [shown, setShown] = createSignal<string | null>(null);
    return (
      <Stack style={{ "inline-size": "min(24rem, 100%)" }}>
        <Message from="user" author="You">
          <Stack gap="2">
            Which of these two fits the launch page?
            <Attachments
              attachments={pictures.map(({ id, name, src }) => ({
                id,
                name,
                size: 84_000,
                type: "image/png",
                preview: src,
              }))}
              onOpen={setShown}
            />
          </Stack>
        </Message>
        <Dialog.Root open={shown() !== null} onOpenChange={(open) => !open && setShown(null)}>
          <Dialog.Content size="lg">
            <Dialog.Title>Pictures in this message</Dialog.Title>
            <MediaViewer
              aria-label="Pictures in this message"
              items={pictures}
              value={shown() ?? "ridge"}
              onValueChange={setShown}
            />
            <Dialog.Actions>
              <Dialog.Close variant="outline">Close</Dialog.Close>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog.Root>
      </Stack>
    );
  },
};
