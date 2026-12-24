import {
  ImageCropper as UiImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
  type ImageCrop,
} from "@ui-sdk/solid/image-cropper";
import { For, merge, omit, Show, type ComponentProps } from "solid-js";
import { imageCropperMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/image-cropper";
import { rotateIcon, swapIcon } from "@culmen/icons";
import { attributed } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";

type UiShape = NonNullable<ComponentProps<typeof UiImageCropper>["shape"]>;

type ImageCropperSpecProps = SpecProps<typeof spec>;

export type ImageCropperShape = NonNullable<ImageCropperSpecProps["shape"]>;

export interface ImageCropperProps
  extends
    ImageCropperSpecProps,
    Omit<
      ComponentProps<typeof UiImageCropper>,
      keyof ImageCropperSpecProps | "class" | "children" | "render" | "aria-label" | "onCropChange"
    > {
  class?: string;
  label: string;
  src: string;
  alt: string;
  onCropChange?: (crop: Required<ImageCrop>, details: ChangeDetails) => void;
}

const corners = ["nw", "ne", "se", "sw"] as const;
const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

export function ImageCropper(props: ImageCropperProps) {
  const { t } = useMessages(imageCropperMessages);
  const merged = merge({ shape: "box", disabled: false, maxZoom: 4 } as const, props);
  const rest = omit(merged, "class", "label", "alt", "aspectRatio", "mode", "onCropChange");
  const isCircle = () => merged.shape === "circle";
  const ratio = () => merged.aspectRatio ?? (isCircle() ? 1 : undefined);
  const mode = () => merged.mode ?? (isCircle() ? "frame" : "box");
  return (
    <UiImageCropper
      {...rest}
      {...(ratio() === undefined ? {} : { aspectRatio: ratio()! })}
      class={["culmen-image-cropper", merged.class]}
      aria-label={merged.label}
      mode={mode()}
      shape={merged.shape as UiShape}
      onCropChange={attributed(merged.onCropChange)}
    >
      {(state) => (
        <>
          <ImageCropperViewport class="culmen-image-cropper__viewport">
            <ImageCropperImage class="culmen-image-cropper__image" alt={merged.alt} />
            <ImageCropperSelection
              class="culmen-image-cropper__selection"
              aria-label={t("imageCropper.selection")}
            >
              <ImageCropperGrid class="culmen-image-cropper__grid" />
            </ImageCropperSelection>
            <Show when={mode() === "box"}>
              <For each={ratio() === undefined ? handles : corners}>
                {(position) => (
                  <ImageCropperHandle
                    class="culmen-image-cropper__handle"
                    position={position}
                    aria-label={t(`imageCropper.handle.${position}`)}
                  />
                )}
              </For>
            </Show>
          </ImageCropperViewport>
          <Show when={state.error}>
            <p class="culmen-image-cropper__error" role="status" ref={createNotice()}>
              {t("imageCropper.failed")}
            </p>
          </Show>
          <div class="culmen-image-cropper__toolbar">
            <ImageCropperZoom
              class="culmen-slider__input"
              aria-label={t("imageCropper.zoom")}
              style={{
                "--culmen-slider-percent": `${((state.zoom - 1) / (merged.maxZoom - 1 || 1)) * 100}%`,
              }}
            />
            <ImageCropperRotate
              class="culmen-button culmen-icon-button"
              data-variant="ghost"
              data-size="md"
              aria-label={t("imageCropper.rotate")}
              title={t("imageCropper.rotate")}
            >
              <Icon icon={rotateIcon} decorative />
            </ImageCropperRotate>
            <ImageCropperFlip
              class="culmen-button culmen-icon-button"
              data-variant="ghost"
              data-size="md"
              aria-label={t("imageCropper.flip")}
              title={t("imageCropper.flip")}
            >
              <Icon icon={swapIcon} decorative />
            </ImageCropperFlip>
          </div>
        </>
      )}
    </UiImageCropper>
  );
}
