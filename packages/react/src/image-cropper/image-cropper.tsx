"use client";

import { attributeChange, imageCropperMessages } from "@culmen/core";
import { rotateIcon, swapIcon } from "@culmen/icons";
import {
  ImageCropper as ImageCropperRoot,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
} from "@ui-sdk/react/image-cropper";
import type { ComponentProps, CSSProperties } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import type { ImageCropperProps } from "./types.ts";

type UiShape = NonNullable<ComponentProps<typeof ImageCropperRoot>["shape"]>;

const corners = ["nw", "ne", "se", "sw"] as const;
const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

function Failure({ text }: { text: string }) {
  const notice = useNotice<HTMLParagraphElement>();
  return (
    <p className="culmen-image-cropper__error" role="status" ref={notice}>
      {text}
    </p>
  );
}

export function ImageCropper({
  shape = "box",
  disabled = false,
  maxZoom = 4,
  className,
  label,
  alt,
  mode,
  aspectRatio,
  onCropChange,
  ...rest
}: ImageCropperProps) {
  const { t } = useMessages(imageCropperMessages);
  const isCircle = shape === "circle";
  const ratio = aspectRatio ?? (isCircle ? 1 : undefined);
  const shownMode = mode ?? (isCircle ? "frame" : "box");
  const picture = (
    <ImageCropperViewport className="culmen-image-cropper__viewport">
      <ImageCropperImage className="culmen-image-cropper__image" alt={alt} />
      <ImageCropperSelection
        className="culmen-image-cropper__selection"
        aria-label={t("imageCropper.selection")}
      >
        <ImageCropperGrid className="culmen-image-cropper__grid" />
      </ImageCropperSelection>
      {shownMode === "box" &&
        (ratio === undefined ? handles : corners).map((position) => (
          <ImageCropperHandle
            key={position}
            className="culmen-image-cropper__handle"
            position={position}
            aria-label={t(`imageCropper.handle.${position}`)}
          />
        ))}
    </ImageCropperViewport>
  );
  const toolbar = (
    <div className="culmen-image-cropper__toolbar">
      <ImageCropperZoom
        className="culmen-slider__input"
        aria-label={t("imageCropper.zoom")}
        style={({ zoom }) =>
          ({
            "--culmen-slider-percent": `${((zoom - 1) / (maxZoom - 1 || 1)) * 100}%`,
          }) as CSSProperties
        }
      />
      <ImageCropperRotate
        className="culmen-button culmen-icon-button"
        data-variant="ghost"
        data-size="md"
        aria-label={t("imageCropper.rotate")}
        title={t("imageCropper.rotate")}
      >
        <Icon icon={rotateIcon} decorative />
      </ImageCropperRotate>
      <ImageCropperFlip
        className="culmen-button culmen-icon-button"
        data-variant="ghost"
        data-size="md"
        aria-label={t("imageCropper.flip")}
        title={t("imageCropper.flip")}
      >
        <Icon icon={swapIcon} decorative />
      </ImageCropperFlip>
    </div>
  );
  return (
    <ImageCropperRoot
      {...rest}
      {...(ratio !== undefined && { aspectRatio: ratio })}
      className={classes("culmen-image-cropper", className)}
      aria-label={label}
      disabled={disabled}
      maxZoom={maxZoom}
      mode={shownMode}
      shape={shape as UiShape}
      onCropChange={(crop, details) => onCropChange?.(crop, attributeChange(details))}
    >
      {({ error }) => (
        <>
          {picture}
          {error && <Failure text={t("imageCropper.failed")} />}
          {toolbar}
        </>
      )}
    </ImageCropperRoot>
  );
}
