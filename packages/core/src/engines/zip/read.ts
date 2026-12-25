const endSize = 22;

const longestComment = 0xff_ff;

const viewOf = async (file: Blob, from: number, to: number) =>
  new DataView(await file.slice(from, to).arrayBuffer());

const readEnd = async (file: Blob) => {
  const start = Math.max(0, file.size - endSize - longestComment);
  const view = await viewOf(file, start, file.size);
  for (let at = view.byteLength - endSize; at >= 0; at -= 1)
    if (view.getUint32(at, true) === 0x06_05_4b_50)
      return {
        count: view.getUint16(at + 10, true),
        size: view.getUint32(at + 12, true),
        offset: view.getUint32(at + 16, true),
      };
  throw new Error("This file is not a zip file.");
};

const readEntry = async (file: Blob, offset: number, size: number, method: number) => {
  if (method !== 0 && method !== 8) throw new Error("This zip file is packed in an unknown way.");
  const header = await viewOf(file, offset, offset + 30);
  const start = offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  const packed = file.slice(start, start + size);
  const bytes =
    method === 0 ? packed : packed.stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(bytes).text();
};

export type ZipTexts = ReadonlyMap<string, () => Promise<string>>;

export const openZip = async (file: Blob): Promise<ZipTexts> => {
  const end = await readEnd(file);
  const view = await viewOf(file, end.offset, end.offset + end.size);
  const decoder = new TextDecoder();
  const texts = new Map<string, () => Promise<string>>();
  let at = 0;
  for (let index = 0; index < end.count; index += 1) {
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameSize = view.getUint16(at + 28, true);
    const offset = view.getUint32(at + 42, true);
    const name = decoder.decode(new Uint8Array(view.buffer, at + 46, nameSize));
    texts.set(name, () => readEntry(file, offset, size, method));
    at += 46 + nameSize + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return texts;
};
