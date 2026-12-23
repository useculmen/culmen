import "@culmen/css/file-preview.css";
import "@culmen/css/item.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/file-preview";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Item } from "../item/item.tsx";
import { Stack } from "../stack/stack.tsx";
import { chartPicture, landscapePicture } from "../story-support/pictures.ts";
import { withIcons } from "../story-support/icons.tsx";
import { FilePreview } from "./file-preview.tsx";

const meta = {
  title: "Components/Data display/FilePreview",
  component: FilePreview,
  parameters: { spec },
  decorators: [withIcons],
  args: { name: "lease-2026.pdf" },
} satisfies Meta<typeof FilePreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FilesInAList: Story = {
  render: () => (
    <Stack gap="2" style={{ "inline-size": "20rem" }}>
      <Item
        media={<FilePreview name="ridge.jpg" src={landscapePicture} />}
        title="ridge.jpg"
        description="1.2 MB"
      />
      <Item
        media={<FilePreview name="retries.png" src={chartPicture} />}
        title="retries.png"
        description="84 kB"
      />
      <Item
        media={<FilePreview name="lease-2026.pdf" />}
        title="lease-2026.pdf"
        description="184 kB"
      />
    </Stack>
  ),
};
