import type { WhiteboardArea, WhiteboardPoint, WhiteboardSize } from "../whiteboard/index.ts";

export interface ComingImage extends WhiteboardArea {
  id: string;
  file: File;
  preview: string;
  status: "uploading" | "failed";
}

const longest = 480;
const smallest = 16;
const unknownSize = { width: 320, height: 240 };
const gap = 24;
const perRow = 4;

export const holdsFiles = ({ dataTransfer }: DragEvent) =>
  dataTransfer?.types.includes("Files") === true;

export const imagesIn = (files: Iterable<File> | null | undefined) =>
  [...(files ?? [])].filter(({ type }) => type.startsWith("image/"));

export const sizeOfImage = (address: string) =>
  new Promise<WhiteboardSize>((resolve) => {
    const image = new Image();
    image.addEventListener("load", () => {
      const { naturalWidth: width, naturalHeight: height } = image;
      if (width === 0 || height === 0) return resolve(unknownSize);
      const scale = Math.min(1, longest / Math.max(width, height));
      return resolve({
        width: Math.max(Math.round(width * scale), smallest),
        height: Math.max(Math.round(height * scale), smallest),
      });
    });
    image.addEventListener("error", () => resolve(unknownSize));
    image.src = address;
  });

export const inRows = (
  sizes: readonly WhiteboardSize[],
  middle: WhiteboardPoint,
): WhiteboardArea[] => {
  const rows = Array.from({ length: Math.ceil(sizes.length / perRow) }, (_, index) =>
    sizes.slice(index * perRow, (index + 1) * perRow),
  );
  const heights = rows.map((row) => Math.max(...row.map(({ height }) => height)));
  const total = heights.reduce((sum, height) => sum + height, (rows.length - 1) * gap);
  let y = middle.y - total / 2;
  return rows.flatMap((row, index) => {
    let x = middle.x - row.reduce((sum, { width }) => sum + width, (row.length - 1) * gap) / 2;
    const placed = row.map((size) => {
      const area = { x: Math.round(x), y: Math.round(y), ...size };
      x += size.width + gap;
      return area;
    });
    y += heights[index]! + gap;
    return placed;
  });
};

export const chooseFiles = (page: Document, onFiles: (files: File[]) => void) => {
  const field = page.createElement("input");
  field.type = "file";
  field.accept = "image/*";
  field.multiple = true;
  field.addEventListener("change", () => onFiles([...(field.files ?? [])]));
  field.click();
};
