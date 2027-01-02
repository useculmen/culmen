"use client";

import { highlightCode, languageOf, type FileKind } from "@culmen/core";
import type { ReactNode } from "react";
import { Page } from "./page.tsx";
import { Pdf } from "./pdf.tsx";
import type { FilePdf } from "./types.ts";

export interface ViewProps {
  fileName: string;
  mediaType: string | undefined;
  alt: string;
  text: string;
  url: string;
  domains: readonly string[] | undefined;
  src: string | Blob | undefined;
  pdf: FilePdf | undefined;
}

export type View = (props: ViewProps) => ReactNode;

const highlightLimit = 100_000;

const loadMedia = async (type: "image" | "video"): Promise<View> => {
  const { MediaViewer } = await import("../media-viewer/media-viewer.tsx");
  return ({ fileName, alt, url }) => (
    <MediaViewer aria-label={fileName} items={[{ id: url, src: url, alt, name: fileName, type }]} />
  );
};

export const loadPdf = async (): Promise<View> => {
  const { PdfViewer } = await import("../pdf-viewer/pdf-viewer.tsx");
  return ({ fileName, src, pdf }) => <PdfViewer {...pdf!} fileName={fileName} src={src} />;
};

export function loadView(kind: Exclude<FileKind, "other">): Promise<View> {
  switch (kind) {
    case "markdown":
      return import("../markdown/markdown.tsx").then(({ Markdown }) => ({ text }) => (
        <Markdown>{text}</Markdown>
      ));
    case "html":
      return Promise.resolve(({ fileName, text, domains }) => (
        <Page fileName={fileName} text={text} domains={domains} />
      ));
    case "pdf":
      return Promise.resolve(({ fileName, url }) => <Pdf fileName={fileName} url={url} />);
    case "table":
      return import("./file-table.tsx").then(({ FileTable }) => ({ fileName, mediaType, text }) => (
        <FileTable fileName={fileName} mediaType={mediaType} text={text} />
      ));
    case "image":
    case "video":
      return loadMedia(kind);
    case "audio":
      return import("../audio-clip/audio-clip.tsx").then(({ AudioClip }) => ({ fileName, url }) => (
        <AudioClip aria-label={fileName} src={url} />
      ));
    case "text":
      return import("../code-block/code-block.tsx").then(
        ({ CodeBlock }) =>
          ({ fileName, text }) => (
            <CodeBlock
              code={text}
              language={languageOf(fileName)}
              highlight={text.length > highlightLimit ? null : highlightCode}
            />
          ),
      );
  }
}
