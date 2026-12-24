"use client";

import { highlightCode, languageOf, type FileKind } from "@culmen/core";
import type { ReactNode } from "react";
import { Page } from "./page.tsx";
import { Pdf } from "./pdf.tsx";

export interface ViewProps {
  name: string;
  mediaType: string | undefined;
  alt: string;
  text: string;
  url: string;
  domains: readonly string[] | undefined;
}

export type View = (props: ViewProps) => ReactNode;

const highlightLimit = 100_000;

const loadMedia = async (type: "image" | "video"): Promise<View> => {
  const { MediaViewer } = await import("../media-viewer/media-viewer.tsx");
  return ({ name, alt, url }) => (
    <MediaViewer aria-label={name} items={[{ id: url, src: url, alt, name, type }]} />
  );
};

export function loadView(kind: Exclude<FileKind, "other">): Promise<View> {
  switch (kind) {
    case "markdown":
      return import("../markdown/markdown.tsx").then(({ Markdown }) => ({ text }) => (
        <Markdown>{text}</Markdown>
      ));
    case "html":
      return Promise.resolve(({ name, text, domains }) => (
        <Page name={name} text={text} domains={domains} />
      ));
    case "pdf":
      return Promise.resolve(({ name, url }) => <Pdf name={name} url={url} />);
    case "table":
      return import("./file-table.tsx").then(({ FileTable }) => ({ name, mediaType, text }) => (
        <FileTable name={name} mediaType={mediaType} text={text} />
      ));
    case "image":
    case "video":
      return loadMedia(kind);
    case "audio":
      return import("../audio-clip/audio-clip.tsx").then(({ AudioClip }) => ({ name, url }) => (
        <AudioClip aria-label={name} src={url} />
      ));
    case "text":
      return import("../code-block/code-block.tsx").then(({ CodeBlock }) => ({ name, text }) => (
        <CodeBlock
          code={text}
          language={languageOf(name)}
          highlight={text.length > highlightLimit ? null : highlightCode}
        />
      ));
  }
}
