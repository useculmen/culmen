import "@culmen/css/file-preview.css";
import "@culmen/css/item.css";
import "@culmen/css/stack.css";
import { chartPicture, landscapePicture } from "@culmen/conformance/samples/pictures";
import spec from "@culmen/core/specs/file-preview";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Item } from "../item/index.ts";
import { Stack } from "../stack/stack.tsx";
import { FilePreview } from "./file-preview.tsx";

const meta = {
  title: "Components/Data display/FilePreview",
  component: FilePreview,
  parameters: { spec },
  args: { fileName: "lease-2026.pdf" },
} satisfies Meta<typeof FilePreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const FilesInAList: Story = {
  render: () => (
    <Stack gap="2" style={{ inlineSize: "20rem" }}>
      <Item
        media={<FilePreview fileName="ridge.jpg" src={landscapePicture} />}
        title="ridge.jpg"
        description="1.2 MB"
      />
      <Item
        media={<FilePreview fileName="retries.png" src={chartPicture} />}
        title="retries.png"
        description="84 kB"
      />
      <Item
        media={<FilePreview fileName="lease-2026.pdf" />}
        title="lease-2026.pdf"
        description="184 kB"
      />
    </Stack>
  ),
};
