"use client";

import {
  fileKind,
  fileTextLimit,
  fileViewerMessages,
  isSvg,
  openFile,
  safeUrl,
  type FileKind,
  type OpenedFile,
} from "@culmen/core";
import { fileTypeIcon } from "@culmen/icons";
import { useEffect, useMemo, useState } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import type { FileViewerProps } from "./types.ts";
import { loadPdf, loadView, type View } from "./views.tsx";

const isMedia = (kind: FileKind) => kind === "image" || kind === "video" || kind === "audio";

const kindOf = (
  fileName: string,
  mediaType: string | undefined,
  { text, view, streaming }: Pick<FileViewerProps, "text" | "view" | "streaming">,
): FileKind => {
  const natural = fileKind(fileName, mediaType);
  if (natural === "other") return text === undefined ? "other" : "text";
  const hasSource =
    natural === "image" ? isSvg(fileName, mediaType) : !isMedia(natural) && natural !== "pdf";
  const asSource = view === "source" || (streaming && (natural === "html" || natural === "image"));
  return asSource && hasSource ? "text" : natural;
};

interface NoticeProps {
  fileName: string;
  state: "loading" | "failed" | "large" | "unsupported" | "ready";
  url: string | undefined;
}

function Notice({ fileName, state, url }: NoticeProps) {
  const { t } = useMessages(fileViewerMessages);
  const message = t(`fileViewer.${state as "loading"}`, { name: fileName });
  const ref = useNotice<HTMLParagraphElement>(() => (state === "loading" ? "" : message));
  return (
    <div className="culmen-file-viewer__notice">
      <Icon icon={fileTypeIcon(fileName)} size="lg" decorative />
      <p className="culmen-file-viewer__message" role="status" ref={ref}>
        {message}
      </p>
      {url && (
        <Link href={url} download={fileName} target="_blank" rel="noopener noreferrer">
          {t("fileViewer.download")}
        </Link>
      )}
    </div>
  );
}

export function FileViewer({
  fileName,
  mediaType,
  text,
  src,
  alt,
  view,
  streaming,
  domains,
  pdf,
  className,
  ...rest
}: FileViewerProps) {
  const kind = kindOf(fileName, mediaType, { text, view, streaming });
  const isGiven = text !== undefined && !isMedia(kind) && kind !== "pdf";
  const isLarge = isGiven && text.length > fileTextLimit;
  const bytes = text !== undefined && (isMedia(kind) || isLarge) ? text : undefined;
  const made = useMemo(() => (bytes === undefined ? undefined : new Blob([bytes])), [bytes]);
  const source = made ?? src;
  const drawsPdf = kind === "pdf" && pdf !== undefined;
  const given = (isGiven && !isLarge) || drawsPdf;
  const request = useMemo(
    () => ({ kind, given, drawsPdf, fileName, mediaType, source }),
    [kind, given, drawsPdf, fileName, mediaType, source],
  );
  const [loaded, setLoaded] = useState<OpenedFile & { request: object; draw?: View }>();

  useEffect(() => {
    let closed = false;
    const wanted = request.kind;
    const file = request.given
      ? undefined
      : openFile(wanted, {
          name: request.fileName,
          mediaType: request.mediaType,
          src: request.source,
        });
    const show = async (result: OpenedFile) => {
      const next =
        result.problem || wanted === "other"
          ? { ...result, request }
          : await (request.drawsPdf ? loadPdf() : loadView(wanted)).then(
              (draw) => ({ ...result, request, draw }),
              () => ({ ...result, request, problem: "failed" as const }),
            );
      if (!closed) setLoaded(next);
    };
    if (file) file.whenOpen((result) => void show(result));
    else void show({});
    return () => {
      closed = true;
      if (!file) return;
      file.close();
      setLoaded(undefined);
    };
  }, [request]);

  const current = loaded?.request === request ? loaded : undefined;
  const opened =
    current ??
    (kind === "other"
      ? {
          problem: "unsupported" as const,
          url: typeof source === "string" ? safeUrl(source) : undefined,
        }
      : undefined);
  const state = opened?.problem ?? (current?.draw ? "ready" : "loading");

  return (
    <div
      {...rest}
      className={classes("culmen-file-viewer", className)}
      data-kind={kind}
      data-state={state}
    >
      {current?.draw ? (
        current.draw({
          fileName,
          mediaType,
          alt: alt ?? fileName,
          text: text ?? current.text ?? "",
          url: current.url ?? "",
          domains,
          src,
          pdf,
        })
      ) : (
        <Notice fileName={fileName} state={state} url={opened?.url} />
      )}
    </div>
  );
}
