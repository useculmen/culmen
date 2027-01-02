import { separatorOf } from "../../file-viewer.ts";
import { createPace } from "./pace.ts";
import {
  createRowReader,
  importLimits,
  ImportReadError,
  tableOf,
  type ImportEncoding,
  type ImportLimits,
  type ReadTable,
} from "./table.ts";

export interface ReadTextOptions {
  limits?: ImportLimits | undefined;
  encoding?: ImportEncoding | undefined;
  separator?: string | undefined;
  hasHeader?: boolean | undefined;
  signal?: AbortSignal | undefined;
  onProgress?: ((progress: { done: number; total: number }) => void) | undefined;
}

const sliceSize = 65_536;

const headSize = 10_000;

const marks: readonly (readonly [bytes: readonly number[], encoding: ImportEncoding])[] = [
  [[0xef, 0xbb, 0xbf], "utf-8"],
  [[0xff, 0xfe], "utf-16le"],
  [[0xfe, 0xff], "utf-16be"],
];

const spreadsheets = [
  [0x50, 0x4b, 0x03, 0x04],
  [0xd0, 0xcf, 0x11, 0xe0],
];

const startsWith = (bytes: Uint8Array, start: readonly number[]) =>
  start.every((byte, index) => bytes[index] === byte);

const markedEncoding = (start: Uint8Array) =>
  marks.find(([bytes]) => startsWith(start, bytes))?.[1];

const separatorLine = /^"?sep=([^"\r\n])"?(?:\r\n|\r|\n|$)/i;

const isTabbed = (file: Blob) =>
  /^text\/tab-separated-values\b/i.test(file.type) ||
  ("name" in file && typeof file.name === "string" && /\.(?:tsv|tab)$/i.test(file.name));

const isFor = (separator: string) => separator.length === 1 && !/["\r\n]/.test(separator);

const readFrom = async <T>(source: () => Promise<T>, signal: AbortSignal | undefined) => {
  try {
    return await source();
  } catch (cause) {
    signal?.throwIfAborted();
    throw new ImportReadError({ code: "unreadable" }, { cause });
  }
};

const checkSize = (file: Blob, { maxFileSize }: Required<ImportLimits>) => {
  if (file.size > maxFileSize)
    throw new ImportReadError({ code: "size", limit: maxFileSize, found: file.size });
};

const startOf = async (file: Blob, signal: AbortSignal | undefined) => {
  const start = await readFrom(async () => file.slice(0, 4).arrayBuffer(), signal);
  signal?.throwIfAborted();
  return new Uint8Array(start);
};

const isSpreadsheet = (start: Uint8Array) => spreadsheets.some((bytes) => startsWith(start, bytes));

async function* textOf(
  file: Blob,
  encoding: ImportEncoding,
  { signal, onProgress }: Pick<ReadTextOptions, "signal" | "onProgress">,
) {
  const decoder = new TextDecoder(encoding, { fatal: true });
  const decode = (bytes?: Uint8Array) => {
    let text: string;
    try {
      text = decoder.decode(bytes, { stream: bytes !== undefined });
    } catch {
      throw new ImportReadError({ code: "encoding" });
    }
    if (text.includes("\0")) throw new ImportReadError({ code: "binary" });
    return text;
  };
  const reader = file.stream().getReader();
  const stop = () => void reader.cancel().catch(() => undefined);
  signal?.addEventListener("abort", stop, { once: true });
  let done = 0;
  const pace = createPace(signal, () => onProgress?.({ done, total: file.size }));
  try {
    for (;;) {
      const chunk = await readFrom(() => reader.read(), signal);
      signal?.throwIfAborted();
      if (chunk.done) break;
      for (let at = 0; at < chunk.value.length; at += sliceSize) {
        const bytes = chunk.value.subarray(at, at + sliceSize);
        yield decode(bytes);
        done += bytes.length;
        if (pace.isDue()) await pace.rest();
      }
    }
    yield decode();
    onProgress?.({ done, total: file.size });
  } finally {
    signal?.removeEventListener("abort", stop);
    stop();
  }
}

const readAs = async (
  file: Blob,
  encoding: ImportEncoding,
  options: ReadTextOptions,
  limits: Required<ImportLimits>,
) => {
  let head = "";
  let separator = options.separator;
  let reader: ReturnType<typeof createRowReader> | undefined;
  const begin = () => {
    const line = separatorLine.exec(head);
    const text = line ? head.slice(line[0].length) : head;
    separator ??=
      line?.[1] ??
      (isTabbed(file)
        ? "\t"
        : separatorOf(text.replaceAll(/"[^"]*"/g, "").replace(/^[\r\n]+/, "")));
    reader = createRowReader(separator, limits);
    reader.push(text);
  };
  for await (const text of textOf(file, encoding, options)) {
    if (reader) reader.push(text);
    else {
      head += text;
      if (head.length >= headSize) begin();
    }
  }
  if (!reader) begin();
  return { ...reader!.end(), separator: separator! };
};

export const readTextTable = async (
  file: Blob,
  options: ReadTextOptions = {},
): Promise<ReadTable> => {
  const { signal, separator } = options;
  const limits = { ...importLimits, ...options.limits };
  signal?.throwIfAborted();
  if (separator !== undefined && !isFor(separator))
    throw new Error("A separator is one character that is no quotation mark and no line break.");
  checkSize(file, limits);
  const start = await startOf(file, signal);
  if (isSpreadsheet(start)) throw new ImportReadError({ code: "spreadsheet" });
  const marked = markedEncoding(start);
  let encoding = options.encoding ?? marked ?? "utf-8";
  let isEncodingGuess = false;
  const read = async () => {
    try {
      return await readAs(file, encoding, options, limits);
    } catch (cause) {
      const mayGuess = options.encoding === undefined && marked === undefined;
      const isWrong = cause instanceof ImportReadError && cause.problem.code === "encoding";
      if (!mayGuess || !isWrong) throw cause;
      encoding = "windows-1252";
      isEncodingGuess = true;
      return readAs(file, encoding, options, limits);
    }
  };
  const { separator: found, ...rows } = await read();
  return tableOf(rows, options.hasHeader, limits, { encoding, isEncodingGuess, separator: found });
};

export interface ImportSheets {
  readonly names: readonly string[];
  readonly chosen: number;
  readonly hidden: number;
}

export interface ReadFileOptions extends ReadTextOptions {
  sheet?: number | undefined;
  onSheets?: ((sheets: ImportSheets) => void) | undefined;
}

const spreadsheetName = /\.(?:xls[xmb]?|xlt[xm]?|f?ods)$/i;

const otherContent = /^(?:\s*<|%PDF-|\{\\rtf)|\0/;

const mustBeText = async (file: Blob, start: Uint8Array, signal: AbortSignal | undefined) => {
  if (!("name" in file && typeof file.name === "string" && spreadsheetName.test(file.name))) return;
  const head = await readFrom(async () => file.slice(0, 1024).arrayBuffer(), signal);
  signal?.throwIfAborted();
  if (otherContent.test(new TextDecoder(markedEncoding(start)).decode(head)))
    throw new ImportReadError({ code: "noSheet" });
};

export const readFileTable = async (
  file: Blob,
  options: ReadFileOptions = {},
): Promise<ReadTable> => {
  const { signal } = options;
  signal?.throwIfAborted();
  checkSize(file, { ...importLimits, ...options.limits });
  const start = await startOf(file, signal);
  if (isSpreadsheet(start)) {
    const { readXlsxTable } = await import("./xlsx.ts");
    return readXlsxTable(file, options);
  }
  await mustBeText(file, start, signal);
  return readTextTable(file, options);
};
