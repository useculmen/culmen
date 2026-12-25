import { checksum, joinChecksums } from "./crc.ts";

export interface ZipEntry {
  name: string;
  size: number;
  checksum: number;
  compressed: Blob;
}

const largestBlock = 0xff_ff;

const firstDay = 0x21;

const utf8Name = 0x08_00;

const encoder = new TextEncoder();

const record = (fields: readonly (readonly [bytes: 2 | 4, value: number])[]) => {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [bytes]) => sum + bytes, 0)));
  let at = 0;
  for (const [bytes, value] of fields) {
    if (bytes === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += bytes;
  }
  return view;
};

const storedBlocks = (bytes: Uint8Array<ArrayBuffer>): BlobPart[] => {
  const parts: BlobPart[] = [];
  for (let from = 0; from < bytes.length; from += largestBlock) {
    const block = bytes.subarray(from, from + largestBlock);
    const sizes = record([
      [2, block.length],
      [2, ~block.length & 0xff_ff],
    ]);
    parts.push(new Uint8Array([0]), sizes, block);
  }
  return parts;
};

export const createZipEntry = (name: string) => {
  const { readable, writable } = new CompressionStream("deflate-raw");
  const writer = writable.getWriter();
  const compressed = new Response(readable).blob();
  let size = 0;
  let sum = 0;
  return {
    write: async (text: string): Promise<void> => {
      const bytes = encoder.encode(text);
      size += bytes.length;
      sum = checksum(bytes, sum);
      await writer.write(bytes);
    },
    finish: async (head = ""): Promise<ZipEntry> => {
      await writer.close();
      const first = encoder.encode(head);
      return {
        name,
        size: first.length + size,
        checksum: joinChecksums(checksum(first), sum, size),
        compressed: new Blob([...storedBlocks(first), await compressed]),
      };
    },
  };
};

export const zipText = async (name: string, text: string): Promise<ZipEntry> => {
  const entry = createZipEntry(name);
  await entry.write(text);
  return entry.finish();
};

export const createZip = (entries: readonly ZipEntry[], type = "application/zip"): Blob => {
  const files: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const shared = [
      [2, 20],
      [2, name.length === entry.name.length ? 0 : utf8Name],
      [2, 8],
      [2, 0],
      [2, firstDay],
      [4, entry.checksum],
      [4, entry.compressed.size],
      [4, entry.size],
      [2, name.length],
      [2, 0],
    ] as const;
    const header = record([[4, 0x04_03_4b_50], ...shared]);
    const listing = record([
      [4, 0x02_01_4b_50],
      [2, 20],
      ...shared,
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
      [4, offset],
    ]);
    files.push(header, name, entry.compressed);
    directory.push(listing, name);
    offset += header.byteLength + name.length + entry.compressed.size;
    directorySize += listing.byteLength + name.length;
  }
  const end = record([
    [4, 0x06_05_4b_50],
    [2, 0],
    [2, 0],
    [2, entries.length],
    [2, entries.length],
    [4, directorySize],
    [4, offset],
    [2, 0],
  ]);
  return new Blob([...files, ...directory, end], { type });
};
