import { languageOf } from "./highlight.ts";
import { safeUrl } from "./message-files.ts";
import { isWebDomain } from "./web-domain.ts";

export type FileKind =
  | "markdown"
  | "html"
  | "pdf"
  | "table"
  | "image"
  | "video"
  | "audio"
  | "text"
  | "other";

export type FileProblem = "failed" | "large" | "unsupported";

export interface OpenedFile {
  url?: string | undefined;
  text?: string | undefined;
  problem?: FileProblem | undefined;
}

export interface FileTable {
  header: readonly string[];
  rows: readonly (readonly string[])[];
  numeric: readonly boolean[];
  more: boolean;
}

const extensions: Readonly<Record<Exclude<FileKind, "other">, string>> = {
  markdown: "md markdown mdown",
  html: "html htm",
  pdf: "pdf",
  table: "csv tsv",
  image: "png jpg jpeg gif webp avif svg bmp ico",
  video: "mp4 webm mov m4v ogv",
  audio: "mp3 wav m4a aac ogg oga opus flac",
  text: "txt text log ini conf env diff patch mdx graphql proto tex rst srt vtt gitignore js javascript jsx mjs cjs ts tsx mts cts java c h cpp cc hpp cs go rs swift kt php scala dart py pyi rb sh bash zsh yaml yml toml r perl pl dockerfile makefile sql json jsonc jsonl ndjson css scss less xml vue svelte",
};

const kindOfExtension = new Map(
  Object.entries(extensions).flatMap(([kind, names]) =>
    names.split(" ").map((name) => [name, kind as FileKind] as const),
  ),
);

const kindOfType: Readonly<Record<string, FileKind>> = {
  "text/markdown": "markdown",
  "text/html": "html",
  "application/pdf": "pdf",
  "text/csv": "table",
  "text/tab-separated-values": "table",
  "application/javascript": "text",
  "application/json": "text",
  "application/xml": "text",
  "application/yaml": "text",
};

const vagueTypes = new Set(["", "text/plain", "application/octet-stream", "video/mp2t"]);

export const fileKind = (name: string, mediaType = ""): FileKind => {
  const type = mediaType.split(";")[0]!.trim().toLowerCase();
  const named = kindOfExtension.get(languageOf(name)) ?? "other";
  if (vagueTypes.has(type)) return named === "other" && type === "text/plain" ? "text" : named;
  if (Object.hasOwn(kindOfType, type)) return kindOfType[type]!;
  const [group] = type.split("/");
  if (group === "image" || group === "video" || group === "audio" || group === "text") return group;
  if (/\+(?:json|xml|yaml)$/.test(type)) return "text";
  return group === "application" && ["markdown", "table", "text"].includes(named) ? named : "other";
};

export const fileTextLimit = 1_000_000;

const isRead = (kind: FileKind) =>
  kind === "markdown" || kind === "html" || kind === "table" || kind === "text";

export const isSvg = (name: string, mediaType = "") =>
  /^image\/svg\b/i.test(mediaType) || languageOf(name) === "svg";

const isPassive = (type: string) =>
  /^(?:image|video|audio)\/(?!.*xml)/i.test(type) || type === "application/pdf";

export const openFile = (
  kind: FileKind,
  {
    name,
    mediaType,
    src,
  }: { name: string; mediaType?: string | undefined; src?: string | Blob | undefined },
) => {
  const controller = new AbortController();
  const urls: string[] = [];
  let closed = false;
  const addressOf = (blob: Blob) => {
    if (closed) return undefined;
    const url = URL.createObjectURL(
      isPassive(blob.type) ? blob : new Blob([blob], { type: "application/octet-stream" }),
    );
    urls.push(url);
    return url;
  };

  const open = async (): Promise<OpenedFile> => {
    if (kind === "image" && src instanceof Blob && isSvg(name, mediaType ?? src.type))
      return { url: `data:image/svg+xml,${encodeURIComponent(await src.text())}` };
    const url = src instanceof Blob ? addressOf(src) : safeUrl(src);
    if (kind === "other" || (kind === "pdf" && !navigator.pdfViewerEnabled))
      return { url, problem: "unsupported" };
    if (url === undefined) return { problem: "failed" };
    if (kind === "image" || kind === "video" || kind === "audio") return { url };
    try {
      let blob = src;
      if (!(blob instanceof Blob)) {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) return { url, problem: "failed" };
        if (isRead(kind) && Number(response.headers.get("content-length")) > fileTextLimit) {
          controller.abort();
          return { url, problem: "large" };
        }
        blob = await response.blob();
      }
      if (kind === "pdf") {
        const isPdf = (await blob.slice(0, 1024).text()).includes("%PDF-");
        return isPdf
          ? { url: addressOf(new Blob([blob], { type: "application/pdf" })) }
          : { url, problem: "failed" };
      }
      return blob.size > fileTextLimit
        ? { url, problem: "large" }
        : { url, text: await blob.text() };
    } catch {
      return { url, problem: "failed" };
    }
  };

  return {
    whenOpen: (show: (file: OpenedFile) => void) =>
      void open().then((file) => {
        if (!closed) show(file);
      }),
    close: () => {
      closed = true;
      controller.abort();
      for (const url of urls) URL.revokeObjectURL(url);
    },
  };
};

const escapeAttribute = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

const ownBase = '<base href="about:srcdoc">';

export const filePage = (html: string, name: string, domains: readonly string[] = []) => {
  const allowed = domains.filter(isWebDomain).join(" ");
  const rule = (directive: string, base: string) =>
    `${directive} ${`${base} ${allowed}`.trim() || "'none'"}`;
  const policy = [
    "default-src 'none'",
    rule("script-src", "'unsafe-inline'"),
    rule("style-src", "'unsafe-inline'"),
    rule("img-src", "data: blob:"),
    rule("media-src", "data: blob:"),
    rule("font-src", "data:"),
    rule("connect-src", ""),
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri about:",
    "form-action 'none'",
  ].join("; ");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}">${ownBase}<title>File</title><style>html,body,iframe{display:block;margin:0;border:0;width:100%;height:100%}</style></head><body><iframe sandbox="allow-scripts" title="${escapeAttribute(name)}" srcdoc="${escapeAttribute(`<!doctype html>${ownBase}${html}`)}"></iframe></body></html>`;
};

const rowLimit = 1000;
const columnLimit = 100;
const cellLimit = 20_000;
const separators = [",", ";", "\t"] as const;

export const separatorOf = (text: string) => {
  const line = text
    .slice(0, 10_000)
    .split(/\r?\n/, 1)[0]!
    .replaceAll(/"[^"]*"/g, "");
  const counts = separators.map((separator) => line.split(separator).length);
  return separators[counts.indexOf(Math.max(...counts))]!;
};

const isNumber = (text: string) => /^[-+−]?[\p{Sc}]?\d[\d.,\s]*%?$/u.test(text);

export const readTable = (source: string, tabbed = false): FileTable => {
  const text = source.replace(/^\uFEFF/, "");
  const separator = tabbed ? "\t" : separatorOf(text);
  const field = new RegExp(
    `"([^"]*(?:""[^"]*)*)"([^\\n\\r${separator}]*)|[^\\n\\r${separator}]*`,
    "y",
  );
  const all: string[][] = [];
  let row: string[] = [];
  let width = 0;
  let cut = false;
  let at = 0;
  const add = (cell: string) => {
    if (row.length < columnLimit) row.push(cell);
    else cut = true;
  };
  while (at < text.length && all.length <= rowLimit && all.length * width <= cellLimit) {
    field.lastIndex = at;
    const [whole, quoted, rest] = field.exec(text)!;
    add(quoted === undefined ? whole : quoted.replaceAll('""', '"') + rest);
    at += whole.length;
    if (text[at] === separator) {
      at += 1;
      if (at < text.length) continue;
      add("");
    }
    if (text[at] === "\r") at += 1;
    if (text[at] === "\n") at += 1;
    if (row.length > 1 || row[0] !== "") all.push(row);
    width = Math.max(width, row.length);
    row = [];
  }
  const [header = [], ...rows] = all.map((cells) =>
    Array.from({ length: width }, (_, index) => cells[index] ?? ""),
  );
  return {
    header,
    rows,
    numeric: header.map((_, index) => {
      const column = rows.map((cells) => cells[index]!.trim()).filter(Boolean);
      return column.length > 0 && column.every(isNumber);
    }),
    more: cut || at < text.length,
  };
};
