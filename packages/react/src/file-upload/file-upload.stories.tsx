import "@culmen/css/file-upload.css";
import spec from "@culmen/core/specs/file-upload";
import { fn } from "storybook/test";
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

const lease = file("lease-2026.pdf", 184_320);
const bill = file("utility-bill.png", 2_411_724);

const photo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><path fill="#7aa5d8" d="M0 0h8v8H0z"/><path fill="#3f6b4b" d="M0 8V6l3-3 2 2 1-1 2 2v2z"/></svg>')}`;

export const Uploading: Story = {
  args: {
    defaultValue: [lease, bill],
    savedFiles: [
      { id: "1", name: "passport.pdf", size: 412_000, href: "#passport" },
      { id: "2", name: "kitchen.jpg", size: 96_000, src: photo },
    ],
    onSavedFileRemove: fn(),
    onRetry: fn(),
    status: (sent) => (sent === lease ? { progress: 0.6 } : { error: "The connection was lost." }),
  },
};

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
