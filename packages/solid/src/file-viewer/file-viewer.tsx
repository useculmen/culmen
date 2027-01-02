import {
  createEffect,
  createMemo,
  createSignal,
  omit,
  Show,
  untrack,
  type Component,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  fileKind,
  filePage,
  frameAddress,
  fileTextLimit,
  fileViewerMessages,
  highlightCode,
  isSvg,
  languageOf,
  openFile,
  safeUrl,
  type FileKind,
  type OpenedFile,
} from "@culmen/core";
import { fileTypeIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { Link } from "../link/link.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PdfViewerProps } from "../pdf-viewer/pdf-viewer.tsx";
import { createNotice } from "../speaker.ts";

export type FilePdf = Pick<
  PdfViewerProps,
  "library" | "assets" | "marks" | "mark" | "onMarkChange"
>;

export interface FileViewerProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  fileName: string;
  mediaType?: string | undefined;
  text?: string | undefined;
  src?: string | Blob | undefined;
  alt?: string | undefined;
  view?: "preview" | "source" | (string & {}) | null | undefined;
  streaming?: boolean | undefined;
  domains?: readonly string[] | undefined;
  pdf?: FilePdf | undefined;
}

interface PartProps {
  fileName: string;
  mediaType: string | undefined;
  alt: string;
  text: string;
  url: string;
  domains: readonly string[] | undefined;
  src: string | Blob | undefined;
  pdf: FilePdf | undefined;
}

type Part = Component<PartProps>;

const highlightLimit = 100_000;

const Page: Part = (props) => {
  const page = createMemo(() => filePage(props.text, props.fileName, props.domains));
  const [address, setAddress] = createSignal<string>();
  createEffect(page, (html) => {
    const url = frameAddress(html);
    setAddress(url);
    return () => URL.revokeObjectURL(url);
  });
  return (
    <iframe
      class="culmen-file-viewer__frame"
      title={props.fileName}
      sandbox="allow-scripts"
      referrerpolicy="no-referrer"
      src={address()}
    />
  );
};

const Pdf: Part = (props) => (
  <iframe
    class="culmen-file-viewer__frame"
    title={props.fileName}
    src={`${props.url}#navpanes=0&view=FitH`}
  />
);

const loadPdf = async (): Promise<Part> => {
  const { PdfViewer } = await import("../pdf-viewer/pdf-viewer.tsx");
  return (props) => <PdfViewer {...props.pdf!} fileName={props.fileName} src={props.src} />;
};

const loadMedia = async (type: "image" | "video"): Promise<Part> => {
  const { MediaViewer } = await import("../media-viewer/media-viewer.tsx");
  return (props) => (
    <MediaViewer
      aria-label={props.fileName}
      items={[{ id: props.url, src: props.url, alt: props.alt, name: props.fileName, type }]}
    />
  );
};

const parts: Record<Exclude<FileKind, "other">, () => Promise<Part>> = {
  markdown: async () => {
    const { Markdown } = await import("../markdown/markdown.tsx");
    return (props) => <Markdown>{props.text}</Markdown>;
  },
  html: () => Promise.resolve(Page),
  pdf: () => Promise.resolve(Pdf),
  table: async () => (await import("./file-table.tsx")).FileTable,
  image: () => loadMedia("image"),
  video: () => loadMedia("video"),
  audio: async () => {
    const { AudioClip } = await import("../audio-clip/audio-clip.tsx");
    return (props) => <AudioClip aria-label={props.fileName} src={props.url} />;
  },
  text: async () => {
    const { CodeBlock } = await import("../code-block/code-block.tsx");
    return (props) => (
      <CodeBlock
        code={props.text}
        language={languageOf(props.fileName)}
        highlight={props.text.length > highlightLimit ? null : highlightCode}
      />
    );
  },
};

const isMedia = (kind: FileKind) => kind === "image" || kind === "video" || kind === "audio";

export function FileViewer(props: FileViewerProps) {
  const { t } = useMessages(fileViewerMessages);
  const rest = omit(
    props,
    "fileName",
    "mediaType",
    "text",
    "src",
    "alt",
    "view",
    "streaming",
    "domains",
    "pdf",
    "class",
  );
  const [loaded, setLoaded] = createSignal<OpenedFile & { Part?: Part | undefined }>();

  const name = createMemo(() => props.fileName);
  const mediaType = createMemo(() => props.mediaType);
  const kind = createMemo((): FileKind => {
    const natural = fileKind(props.fileName, props.mediaType);
    const hasSource =
      natural === "image"
        ? isSvg(props.fileName, props.mediaType)
        : !isMedia(natural) && natural !== "pdf";
    if (natural === "other") return props.text === undefined ? "other" : "text";
    const asSource =
      props.view === "source" || (props.streaming && (natural === "html" || natural === "image"));
    return asSource && hasSource ? "text" : natural;
  });
  const isGiven = createMemo(
    () => props.text !== undefined && !isMedia(kind()) && kind() !== "pdf",
  );
  const isLarge = createMemo(() => isGiven() && props.text!.length > fileTextLimit);
  const source = createMemo(() =>
    props.text !== undefined && (isMedia(kind()) || isLarge()) ? new Blob([props.text]) : props.src,
  );

  const drawsPdf = createMemo(() => kind() === "pdf" && props.pdf !== undefined);

  const opened = () => {
    const src = source();
    return (
      loaded() ??
      (kind() === "other"
        ? {
            problem: "unsupported" as const,
            url: typeof src === "string" ? safeUrl(src) : undefined,
          }
        : undefined)
    );
  };

  createEffect(
    () => ({
      shown: kind(),
      given: (isGiven() && !isLarge()) || drawsPdf(),
      load: drawsPdf() ? loadPdf : undefined,
      file: { name: name(), mediaType: mediaType(), src: source() },
    }),
    ({ shown, given, load, file: wanted }) => {
      let closed = false;
      const file = given ? undefined : openFile(shown, wanted);
      const show = async (result: OpenedFile) => {
        const next =
          result.problem || shown === "other"
            ? result
            : await (load ?? parts[shown])().then(
                (Loaded) => ({ ...result, Part: Loaded }),
                () => ({ ...result, problem: "failed" as const }),
              );
        if (!closed) setLoaded(next);
      };
      if (file) file.whenOpen((result) => void show(result));
      else void show({});
      return () => {
        closed = true;
        file?.close();
        setLoaded(undefined);
      };
    },
  );

  const part = createMemo(() => {
    const View = loaded()?.Part;
    return View && { View };
  });
  const state = () => opened()?.problem ?? (part() ? "ready" : "loading");

  return (
    <div
      {...rest}
      class={["culmen-file-viewer", props.class]}
      data-kind={kind()}
      data-state={state()}
    >
      <Show
        when={part()}
        keyed
        fallback={
          <div class="culmen-file-viewer__notice">
            <Icon icon={fileTypeIcon(props.fileName)} size="lg" decorative />
            <p
              class="culmen-file-viewer__message"
              role="status"
              ref={createNotice(undefined, () =>
                untrack(state) === "loading"
                  ? ""
                  : t(`fileViewer.${untrack(state) as "failed"}`, { name: props.fileName }),
              )}
            >
              {t(`fileViewer.${state() as "loading"}`, { name: props.fileName })}
            </p>
            <Show when={opened()?.url}>
              {(url) => (
                <Link
                  href={url()}
                  download={props.fileName}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("fileViewer.download")}
                </Link>
              )}
            </Show>
          </div>
        }
      >
        {({ View }) => (
          <View
            fileName={props.fileName}
            mediaType={props.mediaType}
            alt={props.alt ?? props.fileName}
            text={props.text ?? opened()?.text ?? ""}
            url={opened()?.url ?? ""}
            domains={props.domains}
            src={props.src}
            pdf={props.pdf}
          />
        )}
      </Show>
    </div>
  );
}
