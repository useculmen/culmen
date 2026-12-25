import { categoryLabel, isMissing, numeric } from "./chart-base.ts";
import type {
  ChartKind,
  ChartLayout,
  ChartLayoutFor,
  ChartOptions,
  ChartRange,
  ChartRow,
  ChartTableRow,
} from "./chart.ts";

export interface ChartWindow {
  start: number;
  end: number;
}

type ChartStop = string | number;

const fewest = 2;

const stopOf = (kind: ChartKind, row: ChartRow, x: string): ChartStop =>
  kind === "scatter" || typeof row[x] === "number" ? numeric(row, x) : categoryLabel(row, x);

const isPlaced = (kind: ChartKind, row: ChartRow, x: string) =>
  kind !== "scatter" || !isMissing(row, x);

export const chartStops = ({
  kind,
  data,
  x,
}: Pick<ChartOptions, "kind" | "data" | "x">): readonly ChartStop[] => {
  const stops = new Set(
    data.filter((row) => isPlaced(kind, row, x)).map((row) => stopOf(kind, row, x)),
  );
  return kind === "scatter" ? [...stops].toSorted((a, b) => Number(a) - Number(b)) : [...stops];
};

const isRising = (stops: readonly ChartStop[]) =>
  stops.every(
    (stop, index) => typeof stop === "number" && (index === 0 || stop > Number(stops[index - 1])),
  );

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

const whole = ({ start, end }: ChartWindow, count: number): ChartWindow => {
  const size = clamp(Math.round(end - start), Math.min(fewest, count), count);
  const first = clamp(Math.round((start + end - size) / 2), 0, count - size);
  return { start: first, end: first + size };
};

export const windowOf = (
  stops: readonly ChartStop[],
  range: ChartRange | null | undefined,
): ChartWindow => {
  const everything = { start: 0, end: stops.length };
  if (!range) return everything;
  const placeOf = (value: ChartStop) => stops.findIndex((stop) => String(stop) === String(value));
  let first = placeOf(range.from);
  let last = placeOf(range.to);
  const rising = isRising(stops);
  if (first < 0) first = rising ? stops.findIndex((stop) => Number(stop) >= Number(range.from)) : 0;
  if (last < 0)
    last = rising
      ? stops.findLastIndex((stop) => Number(stop) <= Number(range.to))
      : stops.length - 1;
  return first < 0 || last < first
    ? everything
    : whole({ start: first, end: last + 1 }, stops.length);
};

export const rangeOf = (stops: readonly ChartStop[], window: ChartWindow): ChartRange | null => {
  const { start, end } = whole(window, stops.length);
  return end - start === stops.length ? null : { from: stops[start]!, to: stops[end - 1]! };
};

export const zoomWindow = (
  { start, end }: ChartWindow,
  count: number,
  factor: number,
  at = (start + end) / 2,
): ChartWindow => {
  const size = clamp((end - start) * factor, Math.min(fewest, count), count);
  const first = clamp(at - ((at - start) / (end - start || 1)) * size, 0, count - size);
  return { start: first, end: first + size };
};

export const panWindow = ({ start, end }: ChartWindow, count: number, by: number): ChartWindow => {
  const size = end - start;
  const first = clamp(start + by, 0, count - size);
  return { start: first, end: first + size };
};

export const zoomLayout = (
  layoutFor: ChartLayoutFor,
  options: ChartOptions,
  everything: ChartLayout,
  range: ChartRange | null,
): ChartLayout => {
  const { kind, data, x, bubble } = options;
  const stops = chartStops(options);
  const { start, end } = windowOf(stops, range);
  if (end - start === stops.length) return everything;
  const shown = new Set(stops.slice(start, end));
  const rows = [...data.keys()].filter(
    (row) => isPlaced(kind, data[row]!, x) && shown.has(stopOf(kind, data[row]!, x)),
  );
  const part = layoutFor({
    ...options,
    data: rows.map((row) => data[row]!),
    bubbleMax: bubble
      ? data.reduce((most, row) => Math.max(most, numeric(row, bubble)), 0)
      : undefined,
  });
  const inData = <Row extends ChartTableRow>(entry: Row) => ({ ...entry, row: rows[entry.row]! });
  return {
    ...part,
    categories: part.categories.map(inData),
    rows: everything.rows,
    columns: everything.columns,
  };
};

export type ChartZoomReason = "zoom" | "pan";

export interface ChartZoomOptions {
  options: () => ChartOptions;
  range: () => ChartRange | null;
  layout: () => ChartLayout;
  activeRow: () => number | null;
  change: (range: ChartRange | null, event: Event, reason: ChartZoomReason) => void;
}

export interface ChartZoomState extends ChartWindow {
  count: number;
  isZoomed: boolean;
  canZoomIn: boolean;
}

export const chartZoomState = (options: ChartOptions, range: ChartRange | null): ChartZoomState => {
  const stops = chartStops(options);
  const count = stops.length;
  const { start, end } = windowOf(stops, range);
  return { start, end, count, isZoomed: end - start < count, canZoomIn: end - start > fewest };
};

export type ChartZoomStep = "in" | "out" | "earlier" | "later" | "reset";

const farthest = Number.MAX_SAFE_INTEGER;

export const stepChartZoom = (
  options: ChartOptions,
  range: ChartRange | null,
  step: ChartZoomStep,
  place?: number,
): ChartRange | null => {
  if (step === "reset") return null;
  const stops = chartStops(options);
  const count = stops.length;
  const now = windowOf(stops, range);
  if (step === "earlier" || step === "later") {
    const by = Math.max(1, Math.round((now.end - now.start) / 2));
    return rangeOf(stops, panWindow(now, count, step === "later" ? by : -by));
  }
  const at = place === undefined ? undefined : place + 0.5;
  const next = whole(zoomWindow(now, count, step === "in" ? 0.5 : 2, at), count);
  const missed =
    place === undefined ? 0 : Math.min(place - next.start, 0) + Math.max(place - next.end + 1, 0);
  return rangeOf(stops, panWindow(next, count, missed));
};

const slop = 4;
const lineHeight = 16;

interface Hold {
  window: ChartWindow;
  x: number;
  spread: number;
  at: number;
}

export function watchChartZoom(plot: HTMLElement, given: ChartZoomOptions) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const pointers = new Map<number, { x: number; y: number }>();
  let hold: Hold | undefined;
  let isMoved = false;
  let wheeled: ChartWindow | undefined;

  const stops = () => chartStops(given.options());
  const width = () => {
    const { left, right } = given.layout().plot;
    return Math.max(right - left, 1);
  };

  const show = (next: ChartWindow, event: Event, reason: ChartZoomReason) => {
    const all = stops();
    const { start, end } = whole(next, all.length);
    const now = windowOf(all, given.range());
    if (start !== now.start || end !== now.end) given.change(rangeOf(all, next), event, reason);
  };

  const placeAt = (clientX: number, { start }: ChartWindow) => {
    const { categories, plot: area } = given.layout();
    const x = clientX - plot.getBoundingClientRect().left;
    const marks = [...new Set(categories.map((category) => category.x))];
    const before = marks.findLastIndex((mark) => mark <= x);
    const [from, to] = [marks[before] ?? area.left, marks[before + 1] ?? area.right];
    const isInside = before >= 0 && before < marks.length - 1;
    const along = clamp((x - from) / Math.max(to - from, 1), 0, 1) * (isInside ? 1 : 0.5);
    return start + Math.max(before + 0.5, 0) + along;
  };

  const measure = () => {
    const points = [...pointers.values()];
    const [first, second = first] = points;
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      spread:
        points.length > 1 ? Math.max(Math.hypot(first!.x - second!.x, first!.y - second!.y), 1) : 1,
    };
  };

  const take = () => {
    if (pointers.size === 0) return (hold = undefined);
    const window = windowOf(stops(), given.range());
    const now = measure();
    return (hold = { ...now, window, at: placeAt(now.x, window) });
  };

  const down = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.isPrimary) pointers.clear();
    if (pointers.size === 0) isMoved = false;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    take();
  };

  const move = (event: PointerEvent) => {
    if (!hold || !pointers.has(event.pointerId)) return;
    if (event.pointerType === "mouse" && event.buttons === 0) return up(event);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const count = stops().length;
    const { window, x, spread, at } = hold;
    const now = measure();
    if (pointers.size === 1) {
      if (window.end - window.start === count) return;
      if (!isMoved && Math.abs(now.x - x) < slop) return;
    }
    if (!isMoved && event.pointerType === "mouse") plot.setPointerCapture(event.pointerId);
    isMoved = true;
    const zoomed = zoomWindow(window, count, spread / now.spread, at);
    const by = ((x - now.x) / width()) * (zoomed.end - zoomed.start);
    show(panWindow(zoomed, count, by), event, pointers.size > 1 ? "zoom" : "pan");
  };

  const up = (event: PointerEvent) => {
    if (pointers.delete(event.pointerId)) take();
  };

  const wheel = (event: WheelEvent) => {
    const count = stops().length;
    const now = windowOf(stops(), given.range());
    const last = wheeled && whole(wheeled, count);
    const from = last && last.start === now.start && last.end === now.end ? wheeled! : now;
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : lineHeight;
    const [across, along] = [event.deltaX * unit, event.deltaY * unit];
    const isZoom = event.ctrlKey || event.metaKey;
    if (isZoom) {
      const factor = 2 ** clamp(along / 100, -0.5, 0.5);
      wheeled = zoomWindow(from, count, factor, placeAt(event.clientX, from));
    } else if (now.end - now.start < count && Math.abs(across) > Math.abs(along)) {
      wheeled = panWindow(from, count, (across / width()) * (from.end - from.start));
    } else return;
    event.preventDefault();
    show(wheeled, event, isZoom ? "zoom" : "pan");
  };

  const key = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target !== plot) return;
    const options = given.options();
    const range = given.range();
    const all = stops();
    const row = given.activeRow();
    const active = row === null ? undefined : options.data[row];
    const found = active ? all.indexOf(stopOf(options.kind, active, options.x)) : -1;
    const place = found < 0 ? undefined : found;
    const step = ({ "+": "in", "=": "in", "-": "out", "0": "reset" } as const)[event.key];
    if (step) {
      event.preventDefault();
      const next = windowOf(all, stepChartZoom(options, range, step, place));
      return show(next, event, "zoom");
    }
    const now = windowOf(all, range);
    const { categories } = given.layout();
    const by = {
      ArrowLeft: row === categories[0]?.row ? -1 : 0,
      ArrowRight: row === categories.at(-1)?.row ? 1 : 0,
      Home: -farthest,
      End: farthest,
    }[event.key];
    if (by) show(panWindow(now, all.length, by), event, "pan");
  };

  plot.dataset["zoomable"] = "";
  plot.addEventListener("pointerdown", down, { signal });
  plot.addEventListener("pointermove", move, { signal });
  plot.addEventListener("pointerup", up, { signal });
  plot.addEventListener("pointercancel", up, { signal });
  plot.addEventListener("wheel", wheel, { signal, passive: false });
  plot.addEventListener("keydown", key, { signal, capture: true });
  plot.addEventListener(
    "click",
    (event) => {
      if (isMoved) event.stopPropagation();
      isMoved = false;
    },
    { signal, capture: true },
  );
  return () => {
    listeners.abort();
    delete plot.dataset["zoomable"];
  };
}
