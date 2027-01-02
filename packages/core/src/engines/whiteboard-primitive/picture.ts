import {
  areasTouch,
  connectorPath,
  isPointInside,
  itemTextSize,
  whiteboardColors,
  strokePath,
  thicknessOf,
  type PlacedWhiteboardConnector,
  type PlacedWhiteboardItem,
  type WhiteboardArea,
  type WhiteboardColor,
  type WhiteboardForm,
  type WhiteboardPoint,
  type WhiteboardStroke,
} from "../whiteboard/index.ts";

interface Ink {
  line: string;
  fill: string;
}

type InkName = WhiteboardColor | "plain" | "frame" | "surface" | "chosen" | "board";

export interface PictureWords {
  known: Map<string, unknown>;
  nameOf: (item: PlacedWhiteboardItem) => string;
  imageOf: (src: string) => HTMLImageElement | undefined;
}

interface Inks extends PictureWords {
  text: string;
  font: string;
  radius: number;
  direction: CanvasDirection;
  of: Record<InkName, Ink>;
}

const inkNames: readonly InkName[] = [
  ...whiteboardColors,
  "plain",
  "frame",
  "surface",
  "chosen",
  "board",
];

const lineHeight = 1.4;
const inset = 12;
const smallestText = 3;
const mostPixels = 16_000_000;

const roomFor: Record<WhiteboardForm, number> = { rectangle: 1, ellipse: 0.7, diamond: 0.5 };

export const readInks = (el: HTMLElement, words: PictureWords): Inks => {
  if (el.childElementCount === 0)
    el.append(
      ...inkNames.map((name) => {
        const ink = el.ownerDocument.createElement("span");
        ink.className = "culmen-whiteboard__ink";
        ink.dataset["ink"] = name;
        if ((whiteboardColors as readonly string[]).includes(name)) ink.dataset["color"] = name;
        return ink;
      }),
    );
  const own = getComputedStyle(el);
  const of = Object.fromEntries(
    [...el.children].map((ink) => {
      const { color, backgroundColor } = getComputedStyle(ink);
      return [(ink as HTMLElement).dataset["ink"], { line: color, fill: backgroundColor }];
    }),
  ) as Record<InkName, Ink>;
  return {
    ...words,
    text: own.color,
    font: own.fontFamily,
    radius: Number.parseFloat(own.borderRadius) || 0,
    direction: getComputedStyle(el.firstElementChild!).direction as CanvasDirection,
    of,
  };
};

const oneByOne = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u;
const upToBreak = /^[^]*[\s\-\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]/u;

const countThatFits = (length: number, fits: (count: number) => boolean) => {
  let least = 1;
  let most = 8;
  while (most < length && fits(most)) {
    least = most;
    most *= 2;
  }
  if (most >= length) {
    if (fits(length)) return length;
    most = length;
  }
  while (most - least > 1) {
    const middle = Math.floor((least + most) / 2);
    if (fits(middle)) least = middle;
    else most = middle;
  }
  return least;
};

const wholeLetters = (text: string, count: number) =>
  /[\uD800-\uDBFF]/.test(text.charAt(count - 1)) ? (count > 1 ? count - 1 : 2) : count;

const wrap = (
  pen: CanvasRenderingContext2D,
  text: string,
  width: number,
  most: number,
): readonly string[] => {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let rest = paragraph;
    do {
      if (lines.length === most) return lines;
      const count = wholeLetters(
        rest,
        countThatFits(
          rest.length,
          (length) => pen.measureText(rest.slice(0, length).trimEnd()).width <= width,
        ),
      );
      const isBreak = count >= rest.length || oneByOne.test(rest.slice(count, count + 2));
      const end = isBreak ? count : (upToBreak.exec(rest.slice(0, count))?.[0].length ?? count);
      lines.push(rest.slice(0, end).trimEnd());
      rest = rest.slice(end);
    } while (rest !== "");
  }
  return lines;
};

const mostKept = 20_000;

const kept = <Value>(known: Map<string, unknown>, key: string, make: () => Value): Value => {
  if (known.has(key)) return known.get(key) as Value;
  if (known.size >= mostKept) known.clear();
  const value = make();
  known.set(key, value);
  return value;
};

const outline = (
  pen: CanvasRenderingContext2D,
  { x, y, width, height }: WhiteboardArea,
  form: WhiteboardForm | undefined,
  radius: number,
  within = 0,
) => {
  const across = Math.max(width - 2 * within, 0);
  const down = Math.max(height - 2 * within, 0);
  pen.beginPath();
  if (form === "ellipse") {
    pen.ellipse(x + width / 2, y + height / 2, across / 2, down / 2, 0, 0, 2 * Math.PI);
    return;
  }
  if (form === "diamond") {
    pen.moveTo(x + width / 2, y + within);
    pen.lineTo(x + width - within, y + height / 2);
    pen.lineTo(x + width / 2, y + height - within);
    pen.lineTo(x + within, y + height / 2);
    pen.closePath();
    return;
  }
  pen.roundRect(x + within, y + within, across, down, Math.max(radius - within, 0));
};

const filled = (
  pen: CanvasRenderingContext2D,
  item: WhiteboardArea,
  form: WhiteboardForm | undefined,
  { line, fill }: Ink,
  radius: number,
  border: number,
) => {
  if (form === "diamond") {
    outline(pen, item, form, radius);
    pen.fillStyle = line;
    pen.fill();
    outline(pen, item, form, radius, 3);
    pen.fillStyle = fill;
    pen.fill();
    return;
  }
  outline(pen, item, form, radius, border / 2);
  pen.fillStyle = fill;
  pen.fill();
  if (border === 0) return;
  pen.strokeStyle = line;
  pen.lineWidth = border;
  pen.stroke();
};

const linePaths = new WeakMap<PlacedLine, Path2D>();

const linePathOf = (item: PlacedLine) => {
  const known = linePaths.get(item);
  if (known) return known;
  const path = new Path2D(
    item.kind === "stroke" ? strokePath(item, item) : connectorPath(item.points, item, item),
  );
  linePaths.set(item, path);
  return path;
};

export type PlacedLine = PlacedWhiteboardConnector | WhiteboardStroke;

const paintLine = (
  pen: CanvasRenderingContext2D,
  item: PlacedLine,
  color: string,
  width: number,
) => {
  pen.save();
  pen.translate(item.x, item.y);
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.stroke(linePathOf(item));
  pen.restore();
};

interface Typed {
  lines: readonly string[];
  font: string;
  align: CanvasTextAlign;
  at: number;
  baseline: number;
  step: number;
  area: WhiteboardArea;
}

const typeText = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  { font: family, known, nameOf, imageOf, direction }: Inks,
): Typed | undefined => {
  if (item.kind === "stroke" || (item.kind === "image" && imageOf(item.src))) return;
  const { x, y, width, height, kind } = item;
  const text = item.text || (kind === "frame" || kind === "image" ? nameOf(item) : "");
  if (!text) return;
  const size = itemTextSize(item);
  const step = size * lineHeight;
  const font = `${kind === "frame" ? 500 : 400} ${size}px ${family}`;
  pen.font = font;
  const shift = kept(known, font, () => {
    const { fontBoundingBoxAscent, fontBoundingBoxDescent } = pen.measureText("");
    return (step + fontBoundingBoxAscent - fontBoundingBoxDescent) / 2;
  });
  const widthOf = (line: string) =>
    kept(known, `${font}\n${line}`, () => pen.measureText(line).width);
  const isFromRight = direction === "rtl";
  if (kind === "frame") {
    const room = Math.max(width - 4, 1);
    const line = kept(known, `${room} ${font}\n${text}`, () => {
      if (pen.measureText(text).width <= room) return text;
      const fits = (count: number) => pen.measureText(`${text.slice(0, count)}…`).width <= room;
      return `${text.slice(0, wholeLetters(text, countThatFits(text.length, fits)))}…`;
    });
    const across = Math.min(widthOf(line), room);
    const top = y - 2 - step;
    return {
      lines: [line],
      font,
      align: isFromRight ? "right" : "left",
      at: isFromRight ? x + width - 2 : x + 2,
      baseline: top + shift,
      step,
      area: {
        x: isFromRight ? x + width - 2 - across : x + 2,
        y: top,
        width: across,
        height: step,
      },
    };
  }
  const isMiddle = kind !== "text" && kind !== "custom";
  const share = kind === "shape" ? roomFor[item.form] : 1;
  const margin = kind === "text" || kind === "connector" ? 0 : inset;
  const room = kind === "connector" ? 184 : Math.max((width - 2 * margin) * share, 1);
  const space = kind === "connector" ? Infinity : Math.max((height - 2 * margin) * share, step);
  const most = Math.max(Math.floor(space / step), 1);
  const lines = kept(known, `${room} ${most} ${font}\n${text}`, () => wrap(pen, text, room, most));
  const down = lines.length * step;
  const top = isMiddle ? y + height / 2 - down / 2 : y + margin;
  const across = kind === "connector" ? Math.max(...lines.map(widthOf)) + 8 : room;
  return {
    lines,
    font,
    align: isMiddle ? "center" : isFromRight ? "right" : "left",
    at: isMiddle ? x + width / 2 : isFromRight ? x + width - margin : x + margin,
    baseline: top + shift,
    step,
    area: { x: x + width / 2 - across / 2, y: top, width: across, height: down },
  };
};

const paintText = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  inks: Inks,
  zoom: number,
) => {
  if (itemTextSize(item) * zoom < smallestText) return;
  const typed = typeText(pen, item, inks);
  if (!typed) return;
  const { lines, font, align, at, baseline, step, area } = typed;
  if (item.kind === "connector") {
    pen.fillStyle = inks.of.board.fill;
    pen.fillRect(area.x, area.y, area.width, area.height);
  }
  pen.font = font;
  pen.textBaseline = "alphabetic";
  pen.textAlign = align;
  pen.fillStyle = item.kind === "frame" ? inks.of.board.line : inks.text;
  for (const [index, line] of lines.entries()) pen.fillText(line, at, baseline + index * step);
};

export const isOnText = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  point: WhiteboardPoint,
  inks: Inks,
) => {
  const typed = typeText(pen, item, inks);
  return typed !== undefined && isPointInside(point, typed.area);
};

export const isOnLine = (
  pen: CanvasRenderingContext2D,
  item: PlacedLine,
  { x, y }: WhiteboardPoint,
  away: number,
) => {
  pen.save();
  pen.resetTransform();
  pen.lineWidth = 2 * away;
  pen.lineCap = "round";
  const isOn = pen.isPointInStroke(linePathOf(item), x - item.x, y - item.y);
  pen.restore();
  return isOn;
};

const paintImage = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  image: HTMLImageElement,
  radius: number,
) => {
  const { x, y, width, height } = item;
  const { naturalWidth, naturalHeight } = image;
  const scale = Math.max(width / naturalWidth, height / naturalHeight);
  const [across, down] = [width / scale, height / scale];
  pen.save();
  outline(pen, item, undefined, radius);
  pen.clip();
  pen.drawImage(
    image,
    (naturalWidth - across) / 2,
    (naturalHeight - down) / 2,
    across,
    down,
    x,
    y,
    width,
    height,
  );
  pen.restore();
};

export const paintItem = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  inks: Inks,
  zoom: number,
  isWriting: boolean,
) => {
  const { of, radius } = inks;
  if (item.kind === "connector") paintLine(pen, item, of[item.color ?? "plain"].line, 2);
  else if (item.kind === "stroke")
    paintLine(
      pen,
      item,
      item.color ? of[item.color].line : inks.text,
      thicknessOf[item.thickness ?? "medium"],
    );
  else if (item.kind === "note") filled(pen, item, undefined, of[item.color ?? "plain"], radius, 0);
  else if (item.kind === "shape")
    filled(pen, item, item.form, of[item.color ?? "plain"], radius, 2);
  else if (item.kind === "frame") filled(pen, item, undefined, of.frame, radius, 2);
  else if (item.kind === "image") {
    const image = inks.imageOf(item.src);
    if (image) paintImage(pen, item, image, radius);
    else filled(pen, item, undefined, of.surface, radius, 1);
  } else if (item.kind === "custom") filled(pen, item, undefined, of.surface, radius, 1);
  if (!isWriting) paintText(pen, item, inks, zoom);
};

export const paintChosen = (
  pen: CanvasRenderingContext2D,
  item: PlacedWhiteboardItem,
  inks: Inks,
  zoom: number,
  isWriting: boolean,
) => {
  const { of } = inks;
  if (item.kind === "connector") {
    paintLine(pen, item, of.chosen.line, 2);
    if (!isWriting) paintText(pen, item, inks, zoom);
    return;
  }
  pen.strokeStyle = of.chosen.line;
  pen.lineWidth = 1.5 / zoom;
  pen.strokeRect(item.x, item.y, item.width, item.height);
};

export const sheetScale = ({ width, height }: WhiteboardArea, zoom: number, density: number) =>
  Math.min(zoom * density, Math.sqrt(mostPixels / (width * height)));

export const startSheet = (
  canvas: HTMLCanvasElement,
  { x, y, width, height }: WhiteboardArea,
  scale: number,
  direction: CanvasDirection,
) => {
  const across = Math.ceil(width * scale);
  const down = Math.ceil(height * scale);
  if (canvas.width !== across || canvas.height !== down) {
    canvas.width = across;
    canvas.height = down;
  }
  canvas.style.cssText = `transform:translate(${x}px,${y}px);width:${width}px;height:${height}px`;
  const pen = canvas.getContext("2d")!;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, across, down);
  pen.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  pen.direction = direction;
  return pen;
};

export const repaint = (
  pen: CanvasRenderingContext2D,
  { x, y }: WhiteboardArea,
  scale: number,
  stale: readonly WhiteboardArea[],
  paint: (pen: CanvasRenderingContext2D, isTouched: (area: WhiteboardArea) => boolean) => void,
) => {
  const spots = stale.map((area) => {
    const left = Math.floor((area.x - x) * scale) - 2;
    const top = Math.floor((area.y - y) * scale) - 2;
    const right = Math.ceil((area.x + area.width - x) * scale) + 2;
    const bottom = Math.ceil((area.y + area.height - y) * scale) + 2;
    return { x: left, y: top, width: right - left, height: bottom - top };
  });
  const areas = spots.map((spot) => ({
    x: x + spot.x / scale,
    y: y + spot.y / scale,
    width: spot.width / scale,
    height: spot.height / scale,
  }));
  const placed = pen.getTransform();
  pen.save();
  pen.resetTransform();
  pen.beginPath();
  for (const spot of spots) pen.rect(spot.x, spot.y, spot.width, spot.height);
  pen.clip();
  for (const spot of spots) pen.clearRect(spot.x, spot.y, spot.width, spot.height);
  pen.setTransform(placed);
  paint(pen, (item) => areas.some((area) => areasTouch(area, item)));
  pen.restore();
};
