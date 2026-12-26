import { toHexColor } from "./controls.ts";

export interface PictureOptions {
  format: "svg" | "png";
  mode?: "light" | "dark";
  scale?: number;
  background?: boolean;
}

interface Drawing {
  svg: SVGSVGElement;
  width: number;
  height: number;
  families: string[];
  weights: Set<number>;
  text: string;
}

const namespace = "http://www.w3.org/2000/svg";
const padding = 16;

const geometry = [
  "d",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "width",
  "height",
  "transform",
];

const plainPaint: Readonly<Record<string, string>> = {
  "stroke-linecap": "butt",
  "stroke-linejoin": "miter",
  "stroke-dasharray": "none",
  "shape-rendering": "auto",
  opacity: "1",
};

const part = (name: string) => `.culmen-chart__${name}`;

const short = (text: string) =>
  text.replaceAll(/-?\d+\.\d+(?:e-?\d+)?/g, (number) => String(Number(Number(number).toFixed(2))));

const create = <Name extends keyof SVGElementTagNameMap>(
  name: Name,
  attributes: Readonly<Record<string, string | number>> = {},
) => {
  const element = document.createElementNS(namespace, name);
  for (const [key, value] of Object.entries(attributes))
    element.setAttribute(key, short(String(value)));
  return element;
};

const createPainter = () => {
  const known = new Map<string, { color: string; opacity: number }>();
  return (value: string) => {
    if (!known.has(value)) {
      const hex = toHexColor(value, { alpha: true }) ?? "#00000000";
      const opacity = hex.length > 7 ? Number.parseInt(hex.slice(7), 16) / 255 : 1;
      known.set(value, { color: opacity === 0 ? "none" : hex.slice(0, 7), opacity });
    }
    return known.get(value)!;
  };
};

type Painter = ReturnType<typeof createPainter>;

const paint = (element: Element, style: CSSStyleDeclaration, painter: Painter) => {
  for (const kind of ["fill", "stroke"] as const) {
    if (kind === "fill" && element.localName === "line") continue;
    const value = style.getPropertyValue(kind);
    const { color, opacity } = value === "none" ? { color: "none", opacity: 1 } : painter(value);
    if (kind === "fill" || color !== "none") element.setAttribute(kind, color);
    const shown = opacity * Number(style.getPropertyValue(`${kind}-opacity`));
    if (color !== "none" && shown < 1) element.setAttribute(`${kind}-opacity`, short(`${shown}`));
    if (kind === "stroke" && color !== "none")
      element.setAttribute("stroke-width", short(style.strokeWidth.replace("px", "")));
  }
  for (const [name, plain] of Object.entries(plainPaint)) {
    const value = style.getPropertyValue(name);
    if (value !== plain && (!name.startsWith("stroke") || element.hasAttribute("stroke")))
      element.setAttribute(name, value.replaceAll("px", "").replace("crispedges", "crispEdges"));
  }
};

const write = (element: Element, style: CSSStyleDeclaration, drawing: Drawing, text: string) => {
  element.setAttribute("font-size", style.fontSize.replace("px", ""));
  element.setAttribute("font-weight", style.fontWeight);
  if (style.letterSpacing !== "normal")
    element.setAttribute("letter-spacing", style.letterSpacing.replace("px", ""));
  if (style.fontVariantNumeric !== "normal")
    element.setAttribute("style", `font-variant-numeric: ${style.fontVariantNumeric}`);
  element.textContent = text;
  drawing.weights.add(Number(style.fontWeight));
  drawing.text += text;
};

const baselineShift = (text: SVGTextElement) => {
  const { y } = text.getBBox();
  text.style.dominantBaseline = "auto";
  return y - text.getBBox().y;
};

const drawText = (source: SVGTextElement, drawing: Drawing, painter: Painter) => {
  const style = getComputedStyle(source);
  const { textAnchor, paintOrder } = style;
  const text = create("text", {
    x: source.getAttribute("x") ?? 0,
    y: Number(source.getAttribute("y")) + baselineShift(source),
  });
  if (textAnchor !== "start") text.setAttribute("text-anchor", textAnchor);
  if (style.direction !== getComputedStyle(source.ownerSVGElement!).direction)
    text.setAttribute("direction", style.direction);
  paint(text, style, painter);
  write(text, style, drawing, source.textContent);
  if (!text.hasAttribute("stroke") || !paintOrder.startsWith("stroke")) return [text];
  const halo = text.cloneNode(true) as SVGTextElement;
  halo.setAttribute("fill", "none");
  halo.setAttribute("aria-hidden", "true");
  for (const name of ["", "-width", "-opacity", "-linecap", "-linejoin", "-dasharray"])
    text.removeAttribute(`stroke${name}`);
  return [halo, text];
};

const drawMarks = (source: Element, drawing: Drawing, painter: Painter): Element[] =>
  [...source.children].flatMap((child) => {
    if (child instanceof SVGTextElement) return drawText(child, drawing, painter);
    const drawn = document.createElementNS(namespace, child.localName);
    for (const name of geometry) {
      const value = child.getAttribute(name);
      if (value !== null) drawn.setAttribute(name, short(value));
    }
    if (child.localName !== "g") {
      paint(drawn, getComputedStyle(child), painter);
      return [drawn];
    }
    drawn.append(...drawMarks(child, drawing, painter));
    return drawn.childNodes.length > 0 ? [drawn] : [];
  });

const ascentOf = ({ fontStyle, fontWeight, fontSize, fontFamily }: CSSStyleDeclaration) => {
  const context = document.createElement("canvas").getContext("2d")!;
  context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  return context.measureText("x").fontBoundingBoxAscent;
};

const forbidden = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const linesOf = (element: Element) => {
  const lines: { text: string; box: DOMRect }[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    let line: (typeof lines)[number] | undefined;
    for (const { segment, index } of new Intl.Segmenter().segment(node.data)) {
      range.setStart(node, index);
      range.setEnd(node, index + segment.length);
      const box = range.getClientRects()[0];
      if (!box?.width) continue;
      if (!line || Math.abs(box.top - line.box.top) > box.height / 2)
        lines.push((line = { text: "", box }));
      line.text += segment;
      const left = Math.min(line.box.left, box.left);
      const right = Math.max(line.box.right, box.right);
      line.box = new DOMRect(left, line.box.top, right - left, line.box.height);
    }
  }
  return lines;
};

const drawWords = (element: Element, origin: DOMRect, drawing: Drawing, painter: Painter) => {
  const style = getComputedStyle(element);
  const ascent = ascentOf(style);
  return linesOf(element).map(({ text, box }) => {
    const words = create("text", {
      x: (style.direction === "rtl" ? box.right : box.left) - origin.left,
      y: box.top + ascent - origin.top,
      fill: painter(style.color).color,
    });
    write(words, style, drawing, text.trimEnd());
    return words;
  });
};

const drawSwatch = (item: Element, origin: DOMRect, painter: Painter) => {
  const style = getComputedStyle(item, "::before");
  const { left, right, top, height: room } = item.getBoundingClientRect();
  const [width, height, border, radius] = [
    style.width,
    style.height,
    style.borderTopWidth,
    style.borderTopLeftRadius,
  ].map((length) => Number.parseFloat(length) || 0) as [number, number, number, number];
  const fill = painter(style.backgroundColor);
  const start = style.direction === "rtl" ? right - width : left;
  return create("rect", {
    x: start - origin.left + border / 2,
    y: top - origin.top + (room - height) / 2 + border / 2,
    width: width - border,
    height: height - border,
    rx: Math.max(Math.min(radius, height / 2) - border / 2, 0),
    fill: fill.color,
    ...(fill.opacity < 1 ? { "fill-opacity": fill.opacity } : {}),
    ...(border ? { stroke: painter(style.borderTopColor).color, "stroke-width": border } : {}),
  });
};

const copyOf = (figure: Element) => {
  const copy = figure.cloneNode() as HTMLElement;
  const heading = document.createElement("div");
  const title = document.createElement("div");
  title.textContent = figure.getAttribute("aria-label");
  title.style.cssText =
    "font-size: var(--culmen-font-size-400); font-weight: var(--culmen-font-weight-semibold)";
  heading.append(title);
  const shown = figure.querySelector(part("part"));
  if (shown?.textContent) heading.append(shown.cloneNode(true));
  const lines = [title, ...(heading.querySelector<HTMLElement>(part("part"))?.children ?? [])];
  const plot = figure.querySelector(part("plot"))!.cloneNode() as HTMLElement;
  const marks = figure.querySelector(part("svg"))!.cloneNode(true) as SVGSVGElement;
  for (const mark of marks.querySelectorAll(`${part("cursor")}, ${part("marker")}[data-active]`))
    mark.remove();
  for (const element of [plot, ...marks.querySelectorAll("[data-active]")])
    element.removeAttribute("data-active");
  plot.append(marks);
  copy.append(heading, plot);
  const legend = figure.querySelector(part("legend"));
  if (legend) copy.append(legend.cloneNode(true));
  const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    text.data = text.data.replace(forbidden, " ");
  }
  copy.style.cssText += `; box-sizing: content-box; inline-size: ${marks.getAttribute("width")}px; max-inline-size: none; margin: 0; padding: 0; border: 0`;
  return { copy, lines, plot, marks };
};

const placeOf = (figure: Element, mode: PictureOptions["mode"]) => {
  const place = document.createElement("div");
  place.style.cssText =
    "position: fixed; inset-block-start: 0; inset-inline-start: 0; visibility: hidden; pointer-events: none";
  if (!mode) return { place, inside: place };
  const inside = document.createElement("div");
  for (const { name, value } of figure.closest(".culmen")?.attributes ?? [])
    if (name !== "id") inside.setAttribute(name, value);
  inside.classList.add("culmen");
  inside.dataset["mode"] = mode;
  place.append(inside);
  return { place, inside };
};

const draw = (figure: Element, { mode, background = true }: PictureOptions): Drawing => {
  const { copy, lines, plot, marks } = copyOf(figure);
  const { place, inside } = placeOf(figure, mode);
  inside.append(copy);
  figure.after(place);
  try {
    const painter = createPainter();
    const style = getComputedStyle(copy);
    const origin = copy.getBoundingClientRect();
    const at = marks.getBoundingClientRect();
    const reach = marks.getBBox();
    const before = Math.max(-reach.x, 0);
    const width = Math.ceil(before + Math.max(at.width, reach.x + reach.width) + 2 * padding);
    const height = Math.ceil(origin.height + 2 * padding);
    const svg = create("svg", { width, height, viewBox: `0 0 ${width} ${height}` });
    const families = style.fontFamily.split(",").map((name) => name.trim().replaceAll(/["']/g, ""));
    const drawing: Drawing = { svg, width, height, families, weights: new Set(), text: "" };
    svg.setAttribute("role", "img");
    svg.setAttribute("font-family", style.fontFamily.replaceAll('"', "'"));
    if (style.direction === "rtl") svg.setAttribute("direction", "rtl");
    const [name, description] = [create("title"), create("desc")];
    name.textContent = lines[0]!.textContent;
    description.textContent = plot.getAttribute("aria-label");
    svg.append(name, description);
    if (background) {
      const probe = document.createElement("span");
      probe.style.color = "var(--culmen-color-bg-surface)";
      inside.append(probe);
      const { color } = painter(getComputedStyle(probe).color);
      svg.append(create("rect", { width, height, fill: color }));
    }
    const sheet = create("g", { transform: `translate(${padding + before} ${padding})` });
    const area = create("g", {
      transform: `translate(${at.left - origin.left} ${at.top - origin.top})`,
    });
    area.append(...drawMarks(marks, drawing, painter));
    const words = (element: Element) => drawWords(element, origin, drawing, painter);
    sheet.append(...lines.flatMap(words), area);
    for (const item of copy.querySelectorAll(part("legend-item")))
      sheet.append(drawSwatch(item, origin, painter), ...words(item));
    svg.append(sheet);
    return drawing;
  } finally {
    place.remove();
  }
};

const rulesIn = (sheet: CSSStyleSheet | CSSGroupingRule): CSSRule[] => {
  let rules: CSSRule[];
  try {
    rules = [...sheet.cssRules];
  } catch {
    return [];
  }
  return rules.flatMap((rule) => {
    if (rule instanceof CSSImportRule) return rule.styleSheet ? rulesIn(rule.styleSheet) : [];
    return rule instanceof CSSGroupingRule ? rulesIn(rule) : [rule];
  });
};

const spanOf = (value: string, fallback: string) => {
  const [low, high = low] = (value || fallback)
    .replace("normal", fallback)
    .replace("bold", "700")
    .split(/\s+/)
    .map(Number.parseFloat) as [number, number?];
  return [low, high] as const;
};

const covers = (range: string, text: string) =>
  !range ||
  range.split(",").some((span) => {
    const [low, high = low] = span.trim().replace(/^U\+/i, "").split("-") as [string, string?];
    const from = Number.parseInt(low.replaceAll("?", "0"), 16);
    const to = Number.parseInt(high.replaceAll("?", "F"), 16);
    return [...text].some((letter) => {
      const code = letter.codePointAt(0)!;
      return code >= from && code <= to;
    });
  });

const dataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result as string));
    reader.addEventListener("error", () => reject(reader.error!));
    reader.readAsDataURL(blob);
  });

const embed = async ({ style, parentStyleSheet }: CSSFontFaceRule) => {
  const source = /url\(\s*(["']?)(.*?)\1\s*\)/.exec(style.getPropertyValue("src"))?.[2];
  if (!source) return "";
  const url = new URL(source, parentStyleSheet?.href ?? document.baseURI);
  if (url.protocol !== "data:" && url.origin !== location.origin) return "";
  const answer = await fetch(url);
  if (!answer.ok) return "";
  const described = ["font-family", "font-style", "font-weight", "font-stretch", "unicode-range"]
    .map((name) => [name, style.getPropertyValue(name)] as const)
    .filter(([, value]) => value)
    .map(([name, value]) => `${name}: ${value}; `)
    .join("");
  return `@font-face { ${described}src: url("${await dataUrl(await answer.blob())}"); }`;
};

const fontsFor = async ({ families, weights, text }: Drawing) => {
  const faces = [...document.styleSheets, ...document.adoptedStyleSheets]
    .flatMap(rulesIn)
    .filter((rule) => rule instanceof CSSFontFaceRule)
    .filter(({ style }) => {
      const [narrow, wide] = spanOf(style.getPropertyValue("font-stretch"), "100");
      const [light, heavy] = spanOf(style.getPropertyValue("font-weight"), "400");
      return (
        families.includes(style.getPropertyValue("font-family").replaceAll(/["']/g, "")) &&
        !/italic|oblique/.test(style.getPropertyValue("font-style")) &&
        narrow <= 100 &&
        wide >= 100 &&
        [...weights].some((weight) => weight >= light && weight <= heavy) &&
        covers(style.getPropertyValue("unicode-range"), text)
      );
    });
  const embedded = await Promise.all(faces.map((face) => embed(face).catch(() => "")));
  return embedded.join("");
};

const textOf = (svg: SVGSVGElement) =>
  new XMLSerializer().serializeToString(svg).replace(forbidden, " ");

const paintPixels = async (
  drawing: Drawing,
  scale = Math.max(globalThis.devicePixelRatio, 2),
): Promise<Blob> => {
  const { svg } = drawing;
  const [width, height] = [drawing.width, drawing.height].map((side) => Math.round(side * scale));
  svg.setAttribute("width", `${width}`);
  svg.setAttribute("height", `${height}`);
  const fonts = await fontsFor(drawing);
  if (fonts) {
    const style = create("style");
    style.textContent = fonts;
    svg.prepend(style);
  }
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(textOf(svg))}`;
  await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  canvas.getContext("2d")!.drawImage(image, 0, 0, width!, height!);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The browser did not draw the picture."))),
      "image/png",
    ),
  );
};

export async function chartPicture(figure: Element, options: PictureOptions): Promise<Blob> {
  if (!figure.querySelector(part("svg"))) throw new Error("There is no drawn chart to save.");
  const drawing = draw(figure, options);
  return options.format === "png"
    ? paintPixels(drawing, options.scale)
    : new Blob([textOf(drawing.svg)], { type: "image/svg+xml" });
}

export function saveFile(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
