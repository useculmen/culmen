import { stackSpans, type Span } from "@ui-sdk/core";

export interface ResourceRow {
  id: string;
  lanes: number;
  above: number;
}

export interface ResourcePlace {
  row: number;
  above: number;
  lane: number;
  start: number;
  size: number;
}

export interface ResourceArrangement {
  rows: readonly ResourceRow[];
  places: ReadonlyMap<string, ResourcePlace>;
  lanes: number;
  beside: (id: string, key: string) => string | undefined;
}

export interface ArrangeResourcesOptions {
  length: number;
  shortest: number;
  least?: ReadonlyMap<string, number> | undefined;
}

export const arrangeResources = (
  parts: readonly Span[],
  tracks: readonly string[],
  { length, shortest, least }: ArrangeResourcesOptions,
): ResourceArrangement => {
  const byTrack = new Map<string, Span[]>(tracks.map((track) => [track, []]));
  for (const part of parts) byTrack.get(part.track)?.push(part);
  const places = new Map<string, ResourcePlace>();
  const rows: ResourceRow[] = [];
  const order: Span[][] = [];
  let above = 0;
  tracks.forEach((track, row) => {
    const spans = byTrack
      .get(track)!
      .toSorted((one, other) => one.start - other.start || other.end - one.end);
    const stacks = stackSpans(
      spans.map((span) => ({ ...span, end: Math.max(span.end, span.start + shortest) })),
    );
    let lanes = Math.max(least?.get(track) ?? 1, 1);
    for (const span of spans) {
      const { lane } = stacks.get(span.id)!;
      lanes = Math.max(lanes, lane + 1);
      places.set(span.id, {
        row,
        above,
        lane,
        start: span.start / length,
        size: (span.end - span.start) / length,
      });
    }
    rows.push({ id: track, lanes, above });
    order.push(spans);
    above += lanes;
  });

  const nearest = (from: number, by: number, start: number) => {
    for (let row = from + by; row >= 0 && row < order.length; row += by) {
      const spans = order[row]!;
      if (spans.length > 0)
        return spans.reduce((best, span) =>
          Math.abs(span.start - start) < Math.abs(best.start - start) ? span : best,
        ).id;
    }
    return undefined;
  };

  return {
    rows,
    places,
    lanes: above,
    beside: (id, key) => {
      const place = places.get(id);
      if (!place) return undefined;
      const spans = order[place.row]!;
      const at = spans.findIndex((span) => span.id === id);
      if (key === "Home") return spans[0]!.id;
      if (key === "End") return spans.at(-1)!.id;
      if (key === "ArrowLeft") return spans[at - 1]?.id ?? id;
      if (key === "ArrowRight") return spans[at + 1]?.id ?? id;
      if (key !== "ArrowUp" && key !== "ArrowDown") return undefined;
      return nearest(place.row, key === "ArrowUp" ? -1 : 1, spans[at]!.start) ?? id;
    },
  };
};
