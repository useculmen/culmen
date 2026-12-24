"use client";

import { isSafeUrl, linkPreviewMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { closeIcon } from "@culmen/icons";
import { useEffect, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { LinkPreviewProps } from "./types.ts";

const hostOf = (href: string) =>
  URL.canParse(href) ? new URL(href).host.replace(/^www\./, "") : undefined;

function Picture({ src, onFail }: { src: string; onFail: (src: string) => void }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (image.current!.complete && image.current!.naturalWidth === 0) onFail(src);
  }, [src, onFail]);
  return (
    <img
      ref={image}
      className="culmen-link-preview__image"
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => onFail(src)}
    />
  );
}

export function LinkPreview({
  href,
  title,
  description,
  site,
  image,
  target,
  rel,
  onRemove,
  className,
  ...rest
}: LinkPreviewProps) {
  const { t } = useMessages(linkPreviewMessages);
  const [failed, setFailed] = useState<string>();
  const shownSite = site ?? hostOf(href);
  return (
    <div {...rest} className={classes("culmen-link-preview", className)}>
      <div className="culmen-link-preview__body">
        {shownSite && <span className="culmen-link-preview__site">{shownSite}</span>}
        {isSafeUrl(href) ? (
          <a className="culmen-link-preview__title" href={href} target={target} rel={rel}>
            {title}
          </a>
        ) : (
          <span className="culmen-link-preview__title">{title}</span>
        )}
        {description && <p className="culmen-link-preview__description">{description}</p>}
      </div>
      {image && image !== failed && <Picture key={image} src={image} onFail={setFailed} />}
      {onRemove && (
        <IconButton
          className="culmen-link-preview__remove"
          icon={closeIcon}
          size="sm"
          tooltip={false}
          aria-label={t("linkPreview.remove", { title })}
          onClick={(event) => onRemove(changeFrom("remove-press", event.nativeEvent))}
        />
      )}
    </div>
  );
}
