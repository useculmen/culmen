import "@culmen/css/image-cropper.css";
import { cropperPicture } from "@culmen/conformance/image-cropper-fixture";
import spec from "@culmen/core/specs/image-cropper";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImageCropper } from "./image-cropper.tsx";

const meta = {
  title: "Components/Forms/ImageCropper",
  component: ImageCropper,
  parameters: { spec },
  args: { label: "Cover photo", src: cropperPicture, alt: "Mountains under a low sun" },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: "min(24rem, 90vi)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ImageCropper>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Wide: Story = { args: { aspectRatio: 16 / 9 } };

export const ProfilePhoto: Story = { args: { shape: "circle", label: "Profile photo" } };

export const Disabled: Story = { args: { disabled: true } };
