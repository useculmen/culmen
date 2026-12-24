import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/image-cropper";
import type { ImageCrop, ImageCropper } from "@ui-sdk/react/image-cropper";
import type { ComponentProps } from "react";

type ImageCropperSpecProps = SpecProps<typeof spec>;

export type ImageCropperShape = NonNullable<ImageCropperSpecProps["shape"]>;

export interface ImageCropperProps
  extends
    ImageCropperSpecProps,
    Omit<
      ComponentProps<typeof ImageCropper>,
      | keyof ImageCropperSpecProps
      | "className"
      | "children"
      | "render"
      | "aria-label"
      | "onCropChange"
    > {
  className?: string | undefined;
  label: string;
  src: string;
  alt: string;
  onCropChange?: (crop: Required<ImageCrop>, details: ChangeDetails) => void;
}
