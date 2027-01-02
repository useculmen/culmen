"use client";

import {
  allowedMediaUrl,
  holdsMedia,
  messagePartsMessages,
  safeUrl,
  type MediaPolicy,
  type MessageFile,
} from "@culmen/core";
import { useState } from "react";
import { AudioClip } from "../audio-clip/audio-clip.tsx";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface FileProps {
  file: MessageFile;
  media: MediaPolicy | undefined;
  onOpen: ((id: string) => void) | undefined;
}

const shownAddress = (
  url: string | null | undefined,
  kind: MessageFile["kind"],
  media: MediaPolicy | undefined,
) => {
  if (!url || kind === "document") return undefined;
  return holdsMedia(url, kind) ? url : allowedMediaUrl(url, kind, media);
};

export function File({ file: { id, kind, url: given, name: ownName }, media, onOpen }: FileProps) {
  const { t } = useMessages(messagePartsMessages);
  const [broken, setBroken] = useState<string>();
  const url = safeUrl(given);
  const name = ownName ?? t(`messageParts.${kind}`);
  const src = shownAddress(url, kind, media);
  if (src && kind === "audio") return <AudioClip aria-label={name} src={src} />;
  if (src && kind === "video")
    return (
      <video
        className="culmen-message-parts__video"
        aria-label={name}
        src={src}
        controls
        preload="metadata"
      />
    );
  if (src && src !== broken) {
    const image = (
      <img
        className="culmen-message-parts__image"
        src={src}
        alt={onOpen ? "" : name}
        onError={() => setBroken(src)}
      />
    );
    if (!onOpen) return image;
    return (
      <button
        className="culmen-message-parts__open"
        type="button"
        aria-label={t("messageParts.open", { name })}
        onClick={() => onOpen(id)}
      >
        {image}
      </button>
    );
  }
  const row = (
    <>
      <FilePreview fileName={ownName ?? ""} />
      <span className="culmen-message-parts__name">{name}</span>
    </>
  );
  if (!url) return <span className="culmen-message-parts__file">{row}</span>;
  if (onOpen)
    return (
      <button className="culmen-message-parts__file" type="button" onClick={() => onOpen(id)}>
        {row}
      </button>
    );
  return (
    <a
      className="culmen-message-parts__file"
      href={url}
      target="_blank"
      rel="noreferrer"
      download={url.startsWith("data:") ? name : undefined}
    >
      {row}
    </a>
  );
}
