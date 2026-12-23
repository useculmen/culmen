import svgpath from "svgpath";
import { fileTypes, PAGE, type FileTypeShape } from "../drawings/file-types.ts";
import type { IconDrawing, IconPath } from "../src/drawing.ts";
import type { FileType } from "../src/file-types.ts";
import { fileTypeStyles, nameFileType, type FileTypeStyle } from "../src/files.ts";
import { outline } from "./draw.ts";

const INK = "var(--culmen-icon-file-ink,light-dark(#fff,#0b0f1a))";
const MARK_AREA = { width: 18.4, height: 16.5, scale: 1.85 };

function enlarge(paths: string[]) {
  const points = paths.flatMap((path) => outline(path).flat());
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(
    MARK_AREA.scale,
    MARK_AREA.width / (right - left),
    MARK_AREA.height / (bottom - top),
  );
  return (path: string) =>
    svgpath(path)
      .translate(-(left + right) / 2, -(top + bottom) / 2)
      .scale(scale)
      .translate(12, 12)
      .round(2)
      .toString();
}

const still = (path: string) => path;

function drawFileType(style: FileTypeStyle, shape: FileTypeShape): IconPath[] {
  const color = `var(--culmen-icon-file,light-dark(${shape.color.join()}))`;
  const spots = shape.spots?.join("");
  const mark = (place: (path: string) => string, paint: string, width: string) => [
    ...(shape.line ? [{ d: place(shape.line), stroke: paint, "stroke-width": width }] : []),
    ...(spots ? [{ d: place(spots), fill: paint, stroke: "none" }] : []),
  ];
  const drawn = [shape.line, spots].filter((path) => path !== undefined);
  if (style === "mark")
    return drawn.length
      ? mark(enlarge(drawn), color, shape.fine ? "1.6" : "2.1")
      : [{ d: PAGE, stroke: color }];
  return style === "filled"
    ? [{ d: PAGE, fill: color, stroke: color }, ...mark(still, INK, shape.fine ? "1.15" : "1.6")]
    : [
        { d: PAGE, fill: `color-mix(in oklab,${color} 14%,transparent)`, stroke: color },
        ...mark(still, color, shape.fine ? "1.1" : "1.55"),
      ];
}

export const fileTypeDrawings = fileTypeStyles.flatMap((style) =>
  Object.entries(fileTypes).map(([type, shape]): IconDrawing => ({
    name: nameFileType(type as FileType, style),
    paths: drawFileType(style, shape),
  })),
);
