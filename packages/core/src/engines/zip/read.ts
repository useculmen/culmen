import { checksum } from "./crc.ts";

export type ZipProblem = "notZip" | "broken" | "encrypted" | "unsupported" | "large";

const messages = {
  notZip: "This file is not a zip file.",
  broken: "This zip file is damaged.",
  encrypted: "This zip file is encrypted.",
  unsupported: "This zip file is packed in an unknown way.",
  large: "This zip file holds too much.",
} as const satisfies Record<ZipProblem, string>;

export class ZipError extends Error {
  readonly problem: ZipProblem;

  constructor(problem: ZipProblem, options?: ErrorOptions) {
    super(messages[problem], options);
    this.name = "ZipError";
    this.problem = problem;
  }
}

export interface ZipLimits {
  maxUnpacked?: number | undefined;
  maxEntries?: number | undefined;
}

export interface ZipPart {
  (): Promise<string>;
  readonly unpackedSize: number;
  readonly bytes: (signal?: AbortSignal) => AsyncGenerator<Uint8Array<ArrayBuffer>, void>;
}

export type ZipTexts = ReadonlyMap<string, ZipPart>;

interface Entry {
  name: Uint8Array;
  method: number;
  sum: number;
  packed: number;
  unpacked: number;
  offset: number;
  end: number;
}

const zipLimits = { maxUnpacked: 1_000_000_000, maxEntries: 10_000 } as const;

const endSize = 22;
const locatorSize = 20;
const localSize = 30;
const listingSize = 46;

const longestComment = 0xff_ff;
const beyond16 = 0xff_ff;
const beyond32 = 0xff_ff_ff_ff;

const encryptedFlags = 0x20_41;

const readSize = 262_144;
const feedSize = 16_384;
const sliceSize = 65_536;

const viewOf = async (file: Blob, from: number, to: number) =>
  new DataView(await file.slice(from, to).arrayBuffer());

const readEnd = async (file: Blob) => {
  const start = Math.max(0, file.size - endSize - locatorSize - longestComment);
  const view = await viewOf(file, start, file.size);
  for (let at = view.byteLength - endSize; at >= 0; at -= 1) {
    if (view.getUint32(at, true) !== 0x06_05_4b_50) continue;
    if (at + endSize + view.getUint16(at + 20, true) !== view.byteLength) continue;
    const locator = at - locatorSize;
    const count = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 12, true);
    const offset = view.getUint32(at + 16, true);
    if (
      (locator >= 0 && view.getUint32(locator, true) === 0x07_06_4b_50) ||
      count === beyond16 ||
      size === beyond32 ||
      offset === beyond32
    )
      throw new ZipError("unsupported");
    const isWhole =
      view.getUint16(at + 4, true) === 0 &&
      view.getUint16(at + 6, true) === 0 &&
      view.getUint16(at + 8, true) === count;
    if (!isWhole || offset + size > start + at) throw new ZipError("broken");
    return { count, size, offset };
  }
  throw new ZipError("notZip");
};

const readDirectory = async (file: Blob, maxEntries: number): Promise<Entry[]> => {
  const { count, size, offset: directory } = await readEnd(file);
  if (count > maxEntries) throw new ZipError("large");
  const view = await viewOf(file, directory, directory + size);
  const entries: Entry[] = [];
  let at = 0;
  for (let index = 0; index < count; index += 1) {
    if (at + listingSize > size || view.getUint32(at, true) !== 0x02_01_4b_50)
      throw new ZipError("broken");
    const nameSize = view.getUint16(at + 28, true);
    const next =
      at + listingSize + nameSize + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    if (next > size) throw new ZipError("broken");
    if (view.getUint16(at + 8, true) & encryptedFlags) throw new ZipError("encrypted");
    const packed = view.getUint32(at + 20, true);
    const unpacked = view.getUint32(at + 24, true);
    const offset = view.getUint32(at + 42, true);
    if (
      packed === beyond32 ||
      unpacked === beyond32 ||
      offset === beyond32 ||
      view.getUint16(at + 34, true) !== 0
    )
      throw new ZipError("unsupported");
    entries.push({
      name: new Uint8Array(view.buffer, at + listingSize, nameSize),
      method: view.getUint16(at + 10, true),
      sum: view.getUint32(at + 16, true),
      packed,
      unpacked,
      offset,
      end: directory,
    });
    at = next;
  }
  if (at !== size) throw new ZipError("broken");
  const inOrder = entries.toSorted((a, b) => a.offset - b.offset);
  for (const [index, entry] of inOrder.entries()) {
    entry.end = inOrder[index + 1]?.offset ?? directory;
    if (entry.offset + localSize + entry.name.length + entry.packed > entry.end)
      throw new ZipError("broken");
  }
  return entries;
};

const findStart = async (file: Blob, { name, method, packed, offset, end }: Entry) => {
  const view = await viewOf(file, offset, offset + localSize + name.length);
  if (view.byteLength < localSize + name.length || view.getUint32(0, true) !== 0x04_03_4b_50)
    throw new ZipError("broken");
  if (view.getUint16(6, true) & encryptedFlags) throw new ZipError("encrypted");
  const isSame =
    view.getUint16(8, true) === method &&
    view.getUint16(26, true) === name.length &&
    name.every((byte, index) => view.getUint8(localSize + index) === byte);
  const start = offset + localSize + name.length + view.getUint16(28, true);
  if (!isSame || start + packed > end) throw new ZipError("broken");
  return start;
};

const packedBytes = (packed: Blob, onFailure: (cause: unknown) => void) => {
  let held = new Uint8Array();
  let from = 0;
  return new ReadableStream<Uint8Array<ArrayBuffer>>(
    {
      pull: async (controller) => {
        if (held.length === 0 && from < packed.size) {
          try {
            held = new Uint8Array(await packed.slice(from, from + readSize).arrayBuffer());
          } catch (cause) {
            onFailure(cause);
            throw cause;
          }
          from += readSize;
        }
        if (held.length === 0) {
          controller.close();
          return;
        }
        controller.enqueue(held.slice(0, feedSize));
        held = held.subarray(feedSize);
      },
    },
    { highWaterMark: 0 },
  );
};

async function* unpack(packed: Blob, method: number, signal: AbortSignal | undefined) {
  let failure: { cause: unknown } | undefined;
  const source = packedBytes(packed, (cause) => {
    failure = { cause };
  });
  const reader = (
    method === 0 ? source : source.pipeThrough(new DecompressionStream("deflate-raw"))
  ).getReader();
  const stop = () => void reader.cancel().catch(() => undefined);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array<ArrayBuffer>>;
      try {
        chunk = await reader.read();
      } catch (cause) {
        signal?.throwIfAborted();
        if (failure) throw failure.cause;
        throw new ZipError("broken", { cause });
      }
      signal?.throwIfAborted();
      if (chunk.done) return;
      for (let at = 0; at < chunk.value.length; at += sliceSize)
        yield chunk.value.subarray(at, at + sliceSize);
    }
  } finally {
    signal?.removeEventListener("abort", stop);
    stop();
  }
}

export const openZip = async (file: Blob, limits: ZipLimits = {}): Promise<ZipTexts> => {
  const { maxUnpacked = zipLimits.maxUnpacked, maxEntries = zipLimits.maxEntries } = limits;
  const entries = await readDirectory(file, maxEntries);
  const decoder = new TextDecoder();
  const parts = new Map<string, ZipPart>();
  let left = maxUnpacked;

  const open = (entry: Entry): ZipPart => {
    async function* bytes(signal?: AbortSignal) {
      signal?.throwIfAborted();
      if (entry.method !== 0 && entry.method !== 8) throw new ZipError("unsupported");
      if (entry.unpacked > left) throw new ZipError("large");
      const start = await findStart(file, entry);
      let size = 0;
      let sum = 0;
      const packed = file.slice(start, start + entry.packed);
      for await (const slice of unpack(packed, entry.method, signal)) {
        size += slice.length;
        left -= slice.length;
        if (left < 0) throw new ZipError("large");
        if (size > entry.unpacked) throw new ZipError("broken");
        sum = checksum(slice, sum);
        yield slice;
      }
      if (size !== entry.unpacked || sum !== entry.sum) throw new ZipError("broken");
    }
    const text = async () => {
      const whole = new TextDecoder();
      let found = "";
      for await (const slice of bytes()) found += whole.decode(slice, { stream: true });
      return found + whole.decode();
    };
    return Object.assign(text, { unpackedSize: entry.unpacked, bytes });
  };

  for (const entry of entries) {
    const name = decoder.decode(entry.name);
    if (parts.has(name)) throw new ZipError("broken");
    parts.set(name, open(entry));
  }
  return parts;
};
