import { hasCommandKey } from "../../controls.ts";
import { keepEqual, keepEqualItems } from "../../keep-equal.ts";
import { letterOf } from "../../letter-key.ts";
import { safeUrl } from "../../message-files.ts";
import type { pdfViewerMessages } from "../../messages/pdf-viewer.ts";
import type { TranslateGroup } from "../../translate.ts";
import {
  openPdf,
  type PdfAnnotation,
  type PdfDocument,
  type PdfLoader,
  type PdfPage,
  type PdfTextLayer,
} from "./library.ts";
import {
  findQuote,
  findWords,
  looseLetters,
  partsOf,
  pdfText,
  type PdfMark,
  type PdfPassage,
  type PdfText,
} from "./text.ts";

export type PdfStatus = "loading" | "ready" | "failed" | "locked";

export interface PdfViewState {
  status: PdfStatus;
  address: string | undefined;
  page: number;
  pageCount: number;
  zoom: number;
  isFitted: boolean;
  missing: string | null;
  search: PdfSearchState;
}

export interface PdfSearchState {
  query: string;
  position: number;
  count: number;
  isDone: boolean;
  hasText: boolean;
}

export interface PdfViewOptions {
  src: string | Blob | undefined;
  library: PdfLoader;
  assets?: string | undefined;
  pageLabel: (page: number) => string;
  linkLabel: () => string;
  brokenLabel: () => string;
  onState: (state: PdfViewState) => void;
  onPage: (page: number) => void;
  onShown: (page: number) => void;
  onLeave: () => void;
}

export interface PdfView {
  goTo: (page: number) => void;
  setMarks: (marks: readonly PdfMark[]) => void;
  show: (mark: string | null) => void;
  search: (query: string) => void;
  step: (direction: 1 | -1) => void;
  zoom: (direction: 1 | -1 | "fit") => void;
  stop: () => void;
}

interface Sheet {
  index: number;
  element: HTMLElement;
  width: number;
  height: number;
  page?: PdfPage;
  canvas?: HTMLCanvasElement;
  drawnAt?: number;
  text?: { layer: PdfTextLayer; element: HTMLElement; marks: HTMLElement };
}

interface Place extends PdfPassage {
  page: number;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const pixelsPerPoint = 96 / 72;
const mostPixels = 2 ** 24;
const mostPages = 10_000;
const zoomSteps = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
const redrawDelay = 150;
const longestTurn = 12;
const spaceAbove = 0.25;

export const pdfStart: PdfViewState = {
  status: "loading",
  address: undefined,
  page: 1,
  pageCount: 0,
  zoom: 1,
  isFitted: true,
  missing: null,
  search: { query: "", position: 0, count: 0, isDone: true, hasText: true },
};

export const nextZoom = (zoom: number, direction: 1 | -1) =>
  direction === 1
    ? (zoomSteps.find((step) => step > zoom + 0.01) ?? zoomSteps.at(-1)!)
    : (zoomSteps.findLast((step) => step < zoom - 0.01) ?? zoomSteps[0]!);

export const pdfSearchResult = (
  { query, position, count, isDone, hasText }: PdfSearchState,
  t: TranslateGroup<typeof pdfViewerMessages>,
) => {
  if (query.trim() === "") return "";
  if (!isDone) return t("pdfViewer.searching", { count });
  if (!hasText) return t("pdfViewer.noText");
  return count === 0 ? t("pdfViewer.none") : t("pdfViewer.position", { at: position, count });
};

export const isFindKey = (event: KeyboardEvent) =>
  letterOf(event) === "f" &&
  hasCommandKey(event) &&
  !event.shiftKey &&
  !event.altKey &&
  !(event.target instanceof Element && event.target.closest(".culmen-pdf-viewer__search"));

const joinLines = (boxes: readonly Box[]): Box[] => {
  const lines: Box[] = [];
  for (const box of boxes) {
    const last = lines.at(-1);
    const height = Math.min(box.bottom - box.top, last ? last.bottom - last.top : 0);
    const isSameLine =
      last !== undefined &&
      Math.min(box.bottom, last.bottom) - Math.max(box.top, last.top) > height / 2 &&
      box.left - last.right < height &&
      last.left - box.right < height;
    if (!isSameLine) lines.push({ ...box });
    else {
      last.left = Math.min(last.left, box.left);
      last.top = Math.min(last.top, box.top);
      last.right = Math.max(last.right, box.right);
      last.bottom = Math.max(last.bottom, box.bottom);
    }
  }
  return lines;
};

const isError = (error: unknown, name: string) => error instanceof Error && error.name === name;

const add = (parent: HTMLElement, tag: string, part: string) => {
  const element = parent.ownerDocument.createElement(tag);
  element.className = `culmen-pdf-viewer__${part}`;
  parent.append(element);
  return element;
};

const place = (
  element: HTMLElement,
  box: Box,
  { width, height }: Pick<DOMRect, "width" | "height">,
) =>
  Object.assign(element.style, {
    left: `${(box.left / width) * 100}%`,
    top: `${(box.top / height) * 100}%`,
    width: `${((box.right - box.left) / width) * 100}%`,
    height: `${((box.bottom - box.top) / height) * 100}%`,
  });

const readText = (items: Parameters<typeof pdfText>[0]) => {
  const content = pdfText(items);
  return { ...content, letters: looseLetters(content.text) };
};

const linkAddress = (url: string | undefined) =>
  url !== undefined && /^(?:mailto|tel):/i.test(url) ? url : safeUrl(url);

export function createPdfView(
  viewport: HTMLElement,
  pages: HTMLElement,
  options: PdfViewOptions,
): PdfView {
  let state = pdfStart;
  let isStopped = false;
  let file: PdfDocument | undefined;
  let close: (() => void) | undefined;
  let sheets: Sheet[] = [];
  let chosenZoom: number | null = null;
  let scale = pixelsPerPoint;
  let space = 0;
  let settledAt = 0;
  let isDrawing = false;
  let drawing: { sheet: Sheet; cancel: () => void } | undefined;
  let redraw: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let marks: readonly PdfMark[] = [];
  const places = new Map<string, Promise<Place | null>>();
  const found = new Map<string, Place>();
  let current: string | null = null;
  let goal: Place | undefined;
  let moves = 0;
  let startAt = 1;
  let isHidden = viewport.clientHeight === 0;
  let matches = new Map<number, PdfPassage[]>();
  let match: { page: number; at: number } | undefined;
  let round = 0;
  let searchFrom: number | undefined;
  const texts = new Map<number, Promise<PdfText & { letters: string }>>();
  const listening = new AbortController();
  const { signal } = listening;

  const update = (next: Partial<PdfViewState>) => {
    if (isStopped) return;
    const kept = keepEqual(state, { ...state, ...next });
    if (kept === state) return;
    state = kept;
    options.onState(state);
  };

  const scaleOf = ({ width }: Sheet) =>
    chosenZoom === null && space > 0 ? Math.min(scale, space / width) : scale;

  const sheetAt = (top: number) => {
    let [low, high] = [0, sheets.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      const { offsetTop, offsetHeight } = sheets[middle]!.element;
      if (offsetTop + offsetHeight > top) high = middle;
      else low = middle + 1;
    }
    return low;
  };

  const seen = () => {
    const { scrollTop, clientHeight } = viewport;
    return { first: sheetAt(scrollTop), last: sheetAt(scrollTop + clientHeight - 1) };
  };

  const pageInView = () => {
    const { scrollTop, clientHeight } = viewport;
    const { first, last } = seen();
    for (let index = first; index <= last; index += 1) {
      const { offsetTop, offsetHeight } = sheets[index]!.element;
      const shown =
        Math.min(offsetTop + offsetHeight, scrollTop + clientHeight) -
        Math.max(offsetTop, scrollTop);
      if (shown * 2 >= Math.min(offsetHeight, clientHeight)) return index + 1;
    }
    return first + 1;
  };

  const scrollTo = (top: number, left = viewport.scrollLeft) => {
    viewport.scrollTo({ top, left, behavior: "instant" });
    settledAt = viewport.scrollTop;
  };

  const keepPlace = (change: () => void) => {
    const { scrollTop, scrollLeft, scrollWidth, clientWidth } = viewport;
    const sheet = sheets[sheetAt(scrollTop)]!;
    const { offsetTop, offsetHeight } = sheet.element;
    const middle = (scrollLeft + clientWidth / 2) / (scrollWidth || 1);
    change();
    const isAbove = scrollTop < offsetTop;
    const into = isAbove
      ? scrollTop - offsetTop
      : ((scrollTop - offsetTop) / (offsetHeight || 1)) * sheet.element.offsetHeight;
    scrollTo(
      sheet.element.offsetTop + into,
      middle * viewport.scrollWidth - viewport.clientWidth / 2,
    );
  };

  const sizeSheets = () => {
    const first = sheets[0]!;
    scale =
      chosenZoom === null
        ? Math.min(space > 0 ? space / first.width : pixelsPerPoint, pixelsPerPoint)
        : chosenZoom * pixelsPerPoint;
    pages.style.setProperty("--culmen-pdf-viewer-scale", String(scale));
    for (const sheet of sheets) sizeSheet(sheet);
    update({ zoom: scale / pixelsPerPoint, isFitted: chosenZoom === null });
  };

  const sizeSheet = (sheet: Sheet) => {
    const { element, width, height } = sheet;
    const first = sheets[0]!;
    const own = scaleOf(sheet);
    const set = (name: string, value: number, usual: number) =>
      value === usual && sheet !== first
        ? element.style.removeProperty(name)
        : element.style.setProperty(name, String(value));
    set("--culmen-pdf-viewer-page-width", width, first.width);
    set("--culmen-pdf-viewer-page-height", height, first.height);
    set("--culmen-pdf-viewer-scale", own, scale);
  };

  const measure = () => {
    const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(pages);
    const next =
      viewport.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd);
    if (next <= 0 || next === space) return;
    space = next;
    if (chosenZoom === null) keepPlace(sizeSheets);
  };

  const drawnAt = (sheet: Sheet) => {
    const wanted = scaleOf(sheet) * devicePixelRatio;
    return Math.min(wanted, Math.sqrt(mostPixels / (sheet.width * sheet.height)));
  };

  const wanted = () => {
    const { first, last } = seen();
    const near = sheets.slice(first, last + 1);
    return [...near, sheets[last + 1], sheets[first - 1]].filter((sheet) => sheet !== undefined);
  };

  const needsDrawing = (sheet: Sheet) => sheet.drawnAt !== drawnAt(sheet);

  const release = (sheet: Sheet) => {
    if (sheet.canvas) sheet.canvas.width = 0;
    if (sheet.element.contains(document.activeElement)) viewport.focus({ preventScroll: true });
    sheet.element.replaceChildren();
    sheet.page?.cleanup();
    delete sheet.canvas;
    delete sheet.drawnAt;
    delete sheet.text;
  };

  const boxesOf = ({ element, text }: Sheet, passage: PdfPassage, content: PdfText) => {
    const origin = element.getBoundingClientRect();
    const boxes = partsOf(content, passage).flatMap(({ item, from, to }) => {
      const node = text!.layer.textDivs[item]?.firstChild;
      if (!(node instanceof Text)) return [];
      const range = document.createRange();
      range.setStart(node, from);
      range.setEnd(node, Math.min(to, node.length));
      const { left, top, right, bottom } = range.getBoundingClientRect();
      return right > left && bottom > top
        ? [
            {
              left: left - origin.left,
              top: top - origin.top,
              right: right - origin.left,
              bottom: bottom - origin.top,
            },
          ]
        : [];
    });
    return joinLines(boxes);
  };

  const drawMarks = async (sheet: Sheet) => {
    if (!sheet.text) return;
    const content = await textOf(sheet.index);
    if (!sheet.text) return;
    sheet.text.marks.replaceChildren();
    const size = sheet.element.getBoundingClientRect();
    const draw = (passage: PdfPassage, part: string, isCurrent: boolean) => {
      for (const box of boxesOf(sheet, passage, content)) {
        const element = add(sheet.text!.marks, "span", part);
        if (isCurrent) element.dataset.current = "";
        place(element, box, size);
      }
    };
    for (const { id } of marks) {
      const passage = found.get(id);
      if (passage?.page === sheet.index) draw(passage, "mark", id === current);
    }
    for (const [at, passage] of (matches.get(sheet.index) ?? []).entries())
      draw(passage, "match", match?.page === sheet.index && match.at === at);
  };

  const redrawMarks = () => {
    for (const sheet of sheets) void drawMarks(sheet);
  };

  const reach = async () => {
    const wantedGoal = goal;
    const sheet = wantedGoal && sheets[wantedGoal.page];
    if (!wantedGoal || !sheet?.text) return;
    const content = await textOf(sheet.index);
    if (goal !== wantedGoal || !sheet.text) return;
    goal = undefined;
    const boxes = boxesOf(sheet, wantedGoal, content);
    if (boxes.length > 0) scrollToBoxes(sheet, boxes);
    if (current !== null && found.get(current) !== wantedGoal) leaveMark();
  };

  const scrollToBoxes = (sheet: Sheet, boxes: readonly Box[]) => {
    const { offsetTop, offsetLeft } = sheet.element;
    const top = offsetTop + Math.min(...boxes.map((box) => box.top));
    const bottom = offsetTop + Math.max(...boxes.map((box) => box.bottom));
    const left = offsetLeft + Math.min(...boxes.map((box) => box.left));
    const right = offsetLeft + Math.max(...boxes.map((box) => box.right));
    const { scrollTop, scrollLeft, clientHeight, clientWidth } = viewport;
    const isSeenAcross = left >= scrollLeft && right <= scrollLeft + clientWidth;
    scrollTo(
      top >= scrollTop && bottom <= scrollTop + clientHeight
        ? scrollTop
        : top - clientHeight * spaceAbove,
      isSeenAcross ? scrollLeft : left - clientWidth * spaceAbove,
    );
    sync();
  };

  const drawLinks = (sheet: Sheet, annotations: readonly PdfAnnotation[]) => {
    const view = sheet.page!.getViewport({ scale: 1 });
    for (const { subtype, rect, url, dest, overlaidText } of annotations) {
      const href = linkAddress(url);
      if (subtype !== "Link" || (href === undefined && !dest)) continue;
      const [x1 = 0, y1 = 0] = view.convertToViewportPoint(rect[0], rect[1]);
      const [x2 = 0, y2 = 0] = view.convertToViewportPoint(rect[2], rect[3]);
      const link = add(sheet.element, href === undefined ? "button" : "a", "link");
      link.setAttribute("aria-label", overlaidText?.trim() || href || options.linkLabel());
      if (link instanceof HTMLAnchorElement)
        Object.assign(link, { href, target: "_blank", rel: "noopener noreferrer" });
      else {
        Object.assign(link, { type: "button" });
        link.addEventListener("click", () => void follow(dest!).catch(() => {}));
      }
      place(
        link,
        {
          left: Math.min(x1, x2),
          top: Math.min(y1, y2),
          right: Math.max(x1, x2),
          bottom: Math.max(y1, y2),
        },
        view,
      );
    }
  };

  const draw = async (sheet: Sheet) => {
    try {
      sheet.page ??= await file!.getPage(sheet.index + 1);
      if (isStopped) return;
      const { width, height } = sheet.page.getViewport({ scale: 1 });
      if (width !== sheet.width || height !== sheet.height)
        keepPlace(() => {
          Object.assign(sheet, { width, height });
          sizeSheet(sheet);
        });
      const at = drawnAt(sheet);
      const canvas = document.createElement("canvas");
      canvas.className = "culmen-pdf-viewer__canvas";
      const view = sheet.page.getViewport({ scale: at });
      canvas.width = Math.max(1, Math.round(view.width));
      canvas.height = Math.max(1, Math.round(view.height));
      const task = sheet.page.render({ canvas, viewport: view } as never);
      drawing = { sheet, cancel: () => task.cancel() };
      await task.promise;
      drawing = undefined;
      if (isStopped) return;
      if (sheet.canvas) {
        sheet.canvas.replaceWith(canvas);
        sheet.canvas.width = 0;
      } else sheet.element.replaceChildren(canvas);
      sheet.canvas = canvas;
      sheet.drawnAt = at;
      if (sheet.text) return;
    } catch (error) {
      drawing = undefined;
      if (isError(error, "RenderingCancelledException")) return;
      sheet.drawnAt = drawnAt(sheet);
      if (sheet.canvas) return;
      sheet.element.replaceChildren();
      add(sheet.element, "p", "broken").textContent = options.brokenLabel();
      return;
    }
    await drawText(sheet).catch(() => undefined);
  };

  const drawText = async (sheet: Sheet) => {
    const page = sheet.page!;
    const { canvas } = sheet;
    const [content, annotations, { TextLayer }] = await Promise.all([
      page.getTextContent(),
      page.getAnnotations(),
      options.library(),
    ]);
    if (isStopped || sheet.canvas !== canvas) return;
    if (!texts.has(sheet.index)) texts.set(sheet.index, Promise.resolve(readText(content.items)));
    const layers = sheet.element;
    const marksLayer = add(layers, "div", "marks");
    marksLayer.ariaHidden = "true";
    const element = add(layers, "div", "text");
    element.style.setProperty("--culmen-pdf-viewer-user-unit", String(page.userUnit));
    const layer = new TextLayer({
      textContentSource: content,
      container: element,
      viewport: page.getViewport({ scale: scaleOf(sheet) }),
    } as never);
    await layer.render();
    for (const lineBreak of element.querySelectorAll("br")) lineBreak.removeAttribute("role");
    if (isStopped || sheet.canvas !== canvas) return;
    sheet.text = { layer, element, marks: marksLayer };
    drawLinks(sheet, annotations);
    await drawMarks(sheet);
    await reach();
  };

  const drawWanted = async () => {
    if (isDrawing) return;
    isDrawing = true;
    for (;;) {
      const next = isStopped ? undefined : wanted().find(needsDrawing);
      if (!next) break;
      await draw(next);
    }
    isDrawing = false;
  };

  const sync = () => {
    if (isStopped || sheets.length === 0 || viewport.clientHeight === 0) return;
    const { first, last } = seen();
    for (const sheet of sheets) {
      const isNear = sheet.index >= first - 2 && sheet.index <= last + 2;
      if (!isNear && sheet.canvas) release(sheet);
    }
    if (drawing && !wanted().includes(drawing.sheet)) {
      const { cancel } = drawing;
      drawing = undefined;
      cancel();
    }
    void drawWanted();
  };

  const setPage = (page: number) => {
    if (page === state.page) return;
    update({ page });
    options.onPage(page);
  };

  const hasLeftMark = () => {
    const boxes = pages.querySelectorAll(".culmen-pdf-viewer__mark[data-current]");
    const { top, bottom } = viewport.getBoundingClientRect();
    return ![...boxes].some((box) => {
      const rect = box.getBoundingClientRect();
      return rect.bottom > top && rect.top < bottom;
    });
  };

  const leaveMark = () => {
    if (current === null) return;
    if (state.missing !== null || (found.has(current) && hasLeftMark())) options.onLeave();
  };

  const leave = () => {
    goal = undefined;
    moves += 1;
  };

  const readScroll = () => {
    if (isStopped || sheets.length === 0 || viewport.clientHeight === 0) return;
    if (Math.abs(viewport.scrollTop - settledAt) >= 1) {
      settledAt = viewport.scrollTop;
      leave();
      searchFrom = undefined;
      setPage(pageInView());
      leaveMark();
    }
    sync();
  };

  const goToSheet = (index: number, { into = 0, isAsked = false } = {}) => {
    const sheet = sheets[index]!;
    const gap = sheets[0]!.element.offsetTop;
    scrollTo(sheet.element.offsetTop - gap + into);
    if (isAsked) update({ page: index + 1 });
    else setPage(index + 1);
    sync();
  };

  const goTo = (page: number) => {
    if (sheets.length === 0) startAt = page;
    if (sheets.length === 0 || page === state.page) return;
    leave();
    searchFrom = undefined;
    goToSheet(Math.max(1, Math.min(Math.trunc(page), sheets.length)) - 1, { isAsked: true });
    const mark = current;
    queueMicrotask(() => {
      if (!isStopped && current === mark) leaveMark();
    });
  };

  const follow = async (dest: string | unknown[]) => {
    const target = typeof dest === "string" ? await file!.getDestination(dest) : dest;
    const [reference, kind, ...rest] = (target ?? []) as [
      unknown,
      { name?: string }?,
      ...unknown[],
    ];
    const index =
      typeof reference === "number" ? reference : await file!.getPageIndex(reference as never);
    const sheet = sheets[index];
    if (isStopped || !sheet) return;
    const top = kind?.name === "XYZ" ? rest[1] : kind?.name?.startsWith("FitH") ? rest[0] : null;
    sheet.page ??= await file!.getPage(index + 1);
    if (isStopped) return;
    const view = sheet.page.getViewport({ scale: scaleOf(sheet) });
    const into = typeof top === "number" ? view.convertToViewportPoint(0, top)[1]! : 0;
    leave();
    goToSheet(index, { into: Math.max(0, into) });
    leaveMark();
    viewport.focus({ preventScroll: true });
  };

  const textOf = (index: number) => {
    const kept = texts.get(index);
    if (kept) return kept;
    const text = file!
      .getPage(index + 1)
      .then((page) => page.getTextContent())
      .then(
        ({ items }) => readText(items),
        () => readText([]),
      );
    texts.set(index, text);
    return text;
  };

  const locate = async (mark: PdfMark): Promise<Place | null> => {
    const hint = mark.page === undefined ? -1 : mark.page - 1;
    const letters = looseLetters(mark.quote);
    if (letters === "") return null;
    for (const index of [hint, ...sheets.keys()]) {
      if (isStopped) return null;
      if (!sheets[index]) continue;
      const page = await textOf(index);
      const passage = page.letters.includes(letters) ? findQuote(page.text, mark) : null;
      if (passage) return { page: index, ...passage };
    }
    return null;
  };

  const placeOf = (mark: PdfMark) => {
    const kept = places.get(mark.id);
    if (kept) return kept;
    const next = locate(mark).then((result) => {
      if (places.get(mark.id) !== next) return null;
      if (result) found.set(mark.id, result);
      return result;
    });
    places.set(mark.id, next);
    return next;
  };

  const showCurrent = async () => {
    const id = current;
    const mark = marks.find((candidate) => candidate.id === id);
    redrawMarks();
    if (!mark || sheets.length === 0) return update({ missing: null });
    const hinted = mark.page !== undefined && sheets[mark.page - 1];
    leave();
    if (hinted && !found.has(mark.id)) goToSheet(hinted.index);
    const from = moves;
    const passage = await placeOf(mark);
    if (isStopped || current !== id || marks.find((other) => other.id === id) !== mark) return;
    update({ missing: passage ? null : id });
    if (!passage) return;
    options.onShown(passage.page + 1);
    await drawMarks(sheets[passage.page]!);
    if (isStopped || current !== id) return;
    if (moves !== from) return leaveMark();
    goal = passage;
    if (state.page !== passage.page + 1 || !sheets[passage.page]!.text) goToSheet(passage.page);
    await reach();
  };

  const findMarks = async () => {
    const wantedMarks = marks;
    for (const mark of wantedMarks) {
      const passage = await placeOf(mark);
      if (isStopped || marks !== wantedMarks) return;
      if (passage) void drawMarks(sheets[passage.page]!);
    }
  };

  const setMarks = (given: readonly PdfMark[]) => {
    const next = keepEqualItems(marks, given);
    if (next.length === marks.length && next.every((mark, index) => mark === marks[index])) return;
    const before = marks.find(({ id }) => id === current);
    for (const mark of marks)
      if (!next.includes(mark)) {
        places.delete(mark.id);
        found.delete(mark.id);
      }
    marks = next;
    if (sheets.length === 0) return;
    if (current !== null && marks.find(({ id }) => id === current) !== before) void showCurrent();
    else redrawMarks();
    void findMarks();
  };

  const show = (mark: string | null) => {
    if (mark === current) return;
    current = mark;
    if (sheets.length > 0) void showCurrent();
  };

  const orderedMatches = () =>
    [...matches.keys()]
      .toSorted((a, b) => a - b)
      .flatMap((page) => matches.get(page)!.map((_, at) => ({ page, at })));

  const reportSearch = (query: string, isDone: boolean, hasText: boolean) => {
    const all = orderedMatches();
    const position =
      match === undefined
        ? 0
        : all.findIndex(({ page, at }) => page === match!.page && at === match!.at) + 1;
    update({ search: { query, isDone, hasText, count: all.length, position } });
  };

  const showMatch = (next: { page: number; at: number }) => {
    match = next;
    leave();
    goal = { page: next.page, ...matches.get(next.page)![next.at]! };
    if (state.page !== next.page + 1 || !sheets[next.page]!.text) {
      goToSheet(next.page);
    }
    redrawMarks();
    void reach();
  };

  const search = async (query: string) => {
    round += 1;
    const own = round;
    matches = new Map();
    match = undefined;
    redrawMarks();
    const words = query.trim().replaceAll(/\s+/g, " ");
    reportSearch(query, words === "", true);
    if (words === "") searchFrom = undefined;
    if (words === "" || sheets.length === 0) return;
    searchFrom ??= state.page - 1;
    const start = searchFrom;
    let hasText = false;
    let reported = performance.now();
    for (let step = 0; step < sheets.length; step += 1) {
      const index = (start + step) % sheets.length;
      const { text } = await textOf(index);
      if (isStopped || round !== own) return;
      hasText ||= text.trim() !== "";
      const passages = findWords(text, words);
      if (passages.length > 0) {
        matches.set(index, passages);
        if (match) void drawMarks(sheets[index]!);
        else showMatch({ page: index, at: 0 });
      }
      if (performance.now() - reported < longestTurn) continue;
      reportSearch(query, false, true);
      await new Promise((resolve) => setTimeout(resolve));
      if (isStopped || round !== own) return;
      reported = performance.now();
    }
    reportSearch(query, true, hasText);
  };

  const step = (direction: 1 | -1) => {
    const all = orderedMatches();
    if (all.length === 0) return;
    const at = all.findIndex(({ page, at: index }) => page === match?.page && index === match.at);
    const next = all[(at + direction + all.length) % all.length]!;
    searchFrom = next.page;
    showMatch(next);
    const { query, isDone, hasText } = state.search;
    reportSearch(query, isDone, hasText);
  };

  const zoom = (direction: 1 | -1 | "fit") => {
    if (sheets.length === 0) return;
    chosenZoom = direction === "fit" ? null : nextZoom(state.zoom, direction);
    keepPlace(sizeSheets);
    syncSoon();
  };

  const syncSoon = () => {
    clearTimeout(redraw);
    redraw = setTimeout(sync, redrawDelay);
  };

  const open = async () => {
    const { src } = options;
    const address =
      src instanceof Blob
        ? URL.createObjectURL(new Blob([src], { type: "application/pdf" }))
        : safeUrl(src);
    try {
      if (src instanceof Blob)
        signal.addEventListener("abort", () => URL.revokeObjectURL(address!));
      if (address === undefined) return update({ status: "failed" });
      const library = await options.library();
      const source = src instanceof Blob ? { data: await src.arrayBuffer() } : { url: address };
      if (isStopped) return;
      const opened = openPdf(library, source, options.assets);
      close = opened.close;
      file = await opened.document;
      if (file.numPages > mostPages) throw new RangeError("Too many pages");
      const page = await file.getPage(1);
      if (isStopped) return;
      const { width, height } = page.getViewport({ scale: 1 });
      sheets = Array.from({ length: file.numPages }, (_, index) => {
        const element = add(pages, "div", "page");
        element.role = "group";
        element.ariaLabel = options.pageLabel(index + 1);
        return { index, element, width, height };
      });
      pages.style.setProperty("--culmen-pdf-viewer-page-width", String(width));
      pages.style.setProperty("--culmen-pdf-viewer-page-height", String(height));
      measure();
      sizeSheets();
      update({ status: "ready", address, pageCount: file.numPages });
      sync();
      goTo(startAt);
      if (current !== null) void showCurrent();
      void findMarks();
      void search(state.search.query);
    } catch (error) {
      update({ status: isError(error, "PasswordException") ? "locked" : "failed", address });
    }
  };

  viewport.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(readScroll);
    },
    { signal, passive: true },
  );
  const sizes = new ResizeObserver(() => {
    if (sheets.length === 0) return;
    measure();
    const wasHidden = isHidden;
    isHidden = viewport.clientHeight === 0;
    if (wasHidden && !isHidden) goToSheet(state.page - 1);
    else syncSoon();
  });
  sizes.observe(viewport);
  void open();

  return {
    goTo,
    setMarks,
    show,
    search: (query) => void search(query),
    step,
    zoom,
    stop() {
      isStopped = true;
      listening.abort();
      sizes.disconnect();
      clearTimeout(redraw);
      cancelAnimationFrame(frame);
      drawing?.cancel();
      close?.();
      pages.replaceChildren();
      pages.removeAttribute("style");
    },
  };
}
