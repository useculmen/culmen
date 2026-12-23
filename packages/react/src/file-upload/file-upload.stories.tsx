import "@culmen/css/file-upload.css";
import spec from "@culmen/core/specs/file-upload";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileUpload } from "./file-upload.tsx";

const file = (name: string, bytes: number) => new File([new Uint8Array(bytes)], name);

const meta = {
  title: "Components/Forms/FileUpload",
  component: FileUpload,
  parameters: { spec },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "22rem" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    label: "Supporting documents",
    multiple: true,
    defaultValue: [file("lease-2026.pdf", 184_320), file("utility-bill.png", 2_411_724)],
  },
} satisfies Meta<typeof FileUpload>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Empty: Story = {
  args: {
    defaultValue: [],
    required: true,
    accept: [".pdf", "image/*"],
    description: "PDF or image, up to 5 MB each.",
  },
};

export const Invalid: Story = {
  args: { defaultValue: [], invalid: true, error: "Add at least one document." },
};

export const Disabled: Story = { args: { disabled: true } };
