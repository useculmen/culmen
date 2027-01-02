"use client";

import { fileTypeIcon } from "@culmen/icons";
import { useCallback, useState } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import type { FilePreviewProps } from "./types.ts";

export function FilePreview({ fileName, src, className, ...rest }: FilePreviewProps) {
  const [failed, setFailed] = useState<string | Blob>();
  const load = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return undefined;
      if (!(src instanceof Blob)) {
        if (image.complete && image.naturalWidth === 0) setFailed(src);
        return undefined;
      }
      const url = URL.createObjectURL(src);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [src],
  );
  const isPicture = typeof src === "string" ? src !== "" : src?.type.startsWith("image/");
  return (
    <span {...rest} className={classes("culmen-file-preview", className)} aria-hidden="true">
      {isPicture && src !== failed ? (
        <img
          ref={load}
          className="culmen-file-preview__image"
          src={typeof src === "string" ? src : undefined}
          alt=""
          onError={() => setFailed(src)}
        />
      ) : (
        <Icon icon={fileTypeIcon(fileName)} size="lg" decorative />
      )}
    </span>
  );
}
