import "@culmen/css/file-preview.css";
import spec from "@culmen/core/specs/file-preview";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FilePreview } from "./file-preview.tsx";

const meta = {
  title: "Components/Data display/FilePreview",
  component: FilePreview,
  parameters: { spec },
  args: { name: "lease-2026.pdf" },
} satisfies Meta<typeof FilePreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
