import { openZip, ZipError, type ZipPart } from "../zip/read.ts";
import { readStoredText, readXmlText, XmlError } from "../zip/xml.ts";
import { createPace } from "./pace.ts";
import type { ReadFileOptions } from "./read-file.ts";
import {
  importLimits,
  ImportReadError,
  tableOf,
  type ReadProblem,
  type ReadTable,
} from "./table.ts";
import { createSheetReader, isTrue, mostRaw } from "./xlsx-sheet.ts";
import { longestCode, shownById, type ShownAs } from "./xlsx-values.ts";
import { attributesOf, createXmlScanner, type XmlHandler } from "./xml-scan.ts";

const unpackedTimes = 10;
const mostSheets = 1000;
const mostStyles = 65_536;
const longestPath = 2000;
const longestName = 255;
const xmlHead = 1024;

const utf16 = (first: Uint8Array) =>
  first[0] === 0xff && first[1] === 0xfe
    ? "utf-16le"
    : first[0] === 0xfe && first[1] === 0xff
      ? "utf-16be"
      : undefined;

const otherEncoding = /^<\?xml[^>]*?\sencoding\s*=\s*["'](?!utf-?(?:8|16)["']|us-ascii["'])/i;

const createDecoder = () => {
  let decoder: TextDecoder | undefined;
  return (bytes?: Uint8Array): string => {
    const isFirst = decoder === undefined;
    decoder ??= new TextDecoder((bytes && utf16(bytes)) ?? "utf-8", { fatal: true });
    let text: string;
    try {
      text = decoder.decode(bytes, { stream: bytes !== undefined });
    } catch {
      throw new XmlError();
    }
    if (isFirst && otherEncoding.test(text.slice(0, xmlHead))) throw new XmlError(true);
    return text;
  };
};

const ignore = () => undefined;

const createReader = (signal: AbortSignal | undefined, onProgress: () => void) => {
  let done = 0;
  const pace = createPace(signal, onProgress);
  return {
    pace,
    done: () => done,
    read: async (part: ZipPart, handler: Partial<XmlHandler>) => {
      const scanner = createXmlScanner({ open: ignore, close: ignore, text: ignore, ...handler });
      const decode = createDecoder();
      for await (const bytes of part.bytes(signal)) {
        scanner.push(decode(bytes));
        done += bytes.length;
        if (pace.isDue()) await pace.rest();
      }
      scanner.push(decode());
      scanner.end();
    },
  };
};

type Reader = ReturnType<typeof createReader>;

interface Link {
  type: string;
  target: string;
}

const resolvePath = (target: string, folder: string) => {
  if (target.length + folder.length > longestPath) throw new XmlError();
  try {
    return decodeURIComponent(new URL(target, `file:///${folder}`).pathname.slice(1));
  } catch {
    throw new XmlError();
  }
};

const readLinks = async (reader: Reader, part: ZipPart) => {
  const links = new Map<string, Link>();
  await reader.read(part, {
    open: (name, raw, path) => {
      if (path.length !== 1 || name !== "Relationship") return;
      const { Id = "", Type = "", Target = "", TargetMode } = attributesOf(raw);
      if (TargetMode === "External") return;
      links.set(readXmlText(Id), {
        type: Type.slice(Type.lastIndexOf("/") + 1),
        target: Target,
      });
    },
  });
  return links;
};

const linkTo = (links: ReadonlyMap<string, Link>, type: string, folder: string) => {
  const found = [...links.values()].find((link) => link.type === type);
  return found && resolvePath(readXmlText(found.target), folder);
};

interface Sheet {
  name: string;
  target: string;
  isHidden: boolean;
}

const readWorkbook = async (reader: Reader, part: ZipPart, links: ReadonlyMap<string, Link>) => {
  const sheets: Sheet[] = [];
  let is1904 = false;
  let isUncalculated = false;
  await reader.read(part, {
    open: (name, raw, path) => {
      if (path.length === 0 && name !== "workbook") throw new ImportReadError({ code: "noSheet" });
      if (path.length === 1 && name === "workbookPr")
        is1904 = isTrue(attributesOf(raw)["date1904"]);
      if (path.length === 1 && name === "calcPr")
        isUncalculated = isTrue(attributesOf(raw)["fullCalcOnLoad"]);
      if (path.length !== 2 || path[1] !== "sheets" || name !== "sheet") return;
      const { id = "", state = "visible", ...own } = attributesOf(raw);
      const link = links.get(readXmlText(id));
      if (!link) throw new XmlError();
      if (link.type !== "worksheet") return;
      if (sheets.length === mostSheets) throw new XmlError(true);
      sheets.push({
        name: readStoredText(own["name"] ?? "").slice(0, longestName),
        target: link.target,
        isHidden: state !== "visible",
      });
    },
  });
  return { sheets, is1904, isUncalculated };
};

const readShown = async (
  reader: Reader,
  part: ZipPart | undefined,
): Promise<readonly ShownAs[]> => {
  const codes = new Map<number, string>();
  const ids: number[] = [];
  if (part)
    await reader.read(part, {
      open: (name, raw, path) => {
        if (path.length !== 2) return;
        if (path[1] === "numFmts" && name === "numFmt") {
          const { numFmtId, formatCode = "" } = attributesOf(raw);
          const code = readStoredText(formatCode);
          if (code.length > longestCode) throw new XmlError();
          codes.set(Number(numFmtId), code);
        } else if (path[1] === "cellXfs" && name === "xf") {
          if (ids.length === mostStyles) throw new XmlError();
          ids.push(Number(attributesOf(raw)["numFmtId"] ?? 0));
        }
      },
    });
  const known = new Map<number, ShownAs>();
  return (ids.length > 0 ? ids : [0]).map((id) => {
    const shown = known.get(id) ?? shownById(id, codes);
    known.set(id, shown);
    return shown;
  });
};

const readShared = async (reader: Reader, part: ZipPart | undefined, most: number) => {
  const shared: (string | number)[] = [];
  if (!part) return shared;
  let raw = "";
  let size = 0;
  let isText = false;
  await reader.read(part, {
    open: (name, _, path) => {
      if (name === "t")
        isText = path[1] === "si" && (path.length === 2 || (path.length === 3 && path[2] === "r"));
    },
    text: (text) => {
      if (!isText) return;
      size += text.length;
      if (size <= most) raw += text;
    },
    close: (name, path) => {
      isText = false;
      if (path.length !== 1 || name !== "si") return;
      shared.push(size > most ? size : readStoredText(raw));
      raw = "";
      size = 0;
    },
  });
  return shared;
};

const compoundStart = 0xd0;

const refuseCompound = async (file: Blob): Promise<never> => {
  const head = new DataView(await file.slice(0, 512).arrayBuffer());
  const sector = head.byteLength === 512 ? head.getUint16(30, true) : 0;
  const directory = head.byteLength === 512 ? head.getUint32(48, true) : 0;
  const start = (directory + 1) * 2 ** Math.min(sector, 12);
  const names = new TextDecoder("utf-16le").decode(
    await file.slice(start, start + 4096).arrayBuffer(),
  );
  throw new ImportReadError({
    code: names.includes("EncryptedPackage") ? "password" : "spreadsheet",
  });
};

const openDocument = "application/vnd.oasis.opendocument.spreadsheet";

const refuseOther = async (mimetype: ZipPart | undefined): Promise<never> => {
  const isOld =
    mimetype && mimetype.unpackedSize < 200 && (await mimetype()).startsWith(openDocument);
  throw new ImportReadError({ code: isOld ? "spreadsheet" : "noSheet" });
};

const decodeName = (name: string) => {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

const keyOf = (path: string) => path.replaceAll("\\", "/").replace(/^\//, "").toLowerCase();

const readTable = async (file: Blob, options: ReadFileOptions): Promise<ReadTable> => {
  const { signal, onProgress, onSheets, sheet: wanted = 0 } = options;
  const limits = { ...importLimits, ...options.limits };
  const [first] = new Uint8Array(await file.slice(0, 1).arrayBuffer());
  if (first === compoundStart) return refuseCompound(file);
  const zip = await openZip(file, { maxUnpacked: limits.maxFileSize * unpackedTimes });
  const parts = new Map<string, ZipPart>();
  for (const [name, part] of zip) {
    const key = keyOf(decodeName(name));
    if (parts.has(key)) throw new ZipError("broken");
    parts.set(key, part);
  }
  const partAt = (path: string) => {
    const part = parts.get(keyOf(path));
    if (!part) throw new ZipError("broken");
    return part;
  };
  const optional = (path: string | undefined) =>
    path === undefined ? undefined : parts.get(keyOf(path));

  let total = file.size;
  const reader = createReader(signal, () =>
    onProgress?.({ done: Math.min(reader.done(), total), total }),
  );
  const packageLinks = parts.get("_rels/.rels");
  if (!packageLinks) return refuseOther(parts.get("mimetype"));
  const main = linkTo(await readLinks(reader, packageLinks), "officeDocument", "");
  if (main === undefined) throw new ImportReadError({ code: "noSheet" });
  if (/\.bin$/i.test(main)) throw new ImportReadError({ code: "spreadsheet" });
  const folder = main.slice(0, main.lastIndexOf("/") + 1);
  const ownLinks = parts.get(keyOf(`${folder}_rels/${main.slice(folder.length)}.rels`));
  const links = ownLinks ? await readLinks(reader, ownLinks) : new Map<string, Link>();
  const { sheets, is1904, isUncalculated } = await readWorkbook(reader, partAt(main), links);
  const visible = sheets.filter(({ isHidden }) => !isHidden);
  const chosen = visible[wanted] ? wanted : 0;
  const sheet = visible[chosen];
  if (!sheet) throw new ImportReadError({ code: "noSheet" });
  onSheets?.({
    names: visible.map(({ name }) => name),
    chosen,
    hidden: sheets.length - visible.length,
  });
  const styles = optional(linkTo(links, "styles", folder));
  const strings = optional(linkTo(links, "sharedStrings", folder));
  const own = partAt(resolvePath(readXmlText(sheet.target), folder));
  total =
    reader.done() + own.unpackedSize + (styles?.unpackedSize ?? 0) + (strings?.unpackedSize ?? 0);
  const shown = await readShown(reader, styles);
  const shared = await readShared(reader, strings, mostRaw(limits));
  const rows = createSheetReader({ shared, shown, is1904, isUncalculated, limits });
  await reader.read(own, rows.handler);
  const { notes, hiddenRows, hiddenColumns, ...found } = await rows.end(reader.pace);
  onProgress?.({ done: total, total });
  return tableOf(found, options.hasHeader, limits, { notes, hiddenRows, hiddenColumns });
};

const zipProblems = {
  notZip: "broken",
  broken: "broken",
  unsupported: "unusual",
  encrypted: "password",
} as const satisfies Partial<Record<ZipError["problem"], ReadProblem["code"]>>;

export const readXlsxTable = async (
  file: Blob,
  options: ReadFileOptions = {},
): Promise<ReadTable> => {
  try {
    return await readTable(file, options);
  } catch (cause) {
    options.signal?.throwIfAborted();
    if (cause instanceof XmlError)
      throw new ImportReadError({ code: cause.isUnusual ? "unusual" : "broken" }, { cause });
    if (cause instanceof ZipError)
      throw new ImportReadError(
        cause.problem === "large"
          ? {
              code: "unpacked",
              limit: (options.limits?.maxFileSize ?? importLimits.maxFileSize) * unpackedTimes,
            }
          : { code: zipProblems[cause.problem] },
        { cause },
      );
    if (cause instanceof DOMException) throw new ImportReadError({ code: "unreadable" }, { cause });
    throw cause;
  }
};
