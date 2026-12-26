export const heatmapLevels = [1, 2, 3, 4, 5] as const;

export type HeatmapLevel = (typeof heatmapLevels)[number];

export interface HeatmapOptions {
  data: readonly Readonly<Record<string, unknown>>[];
  x: string;
  y: string;
  value: string;
  min?: number | undefined;
  max?: number | undefined;
}

export interface HeatmapCell {
  value: number;
  level: HeatmapLevel;
}

export interface HeatmapLayout {
  columns: string[];
  rows: { label: string; cells: (HeatmapCell | undefined)[] }[];
  low: number | undefined;
  high: number | undefined;
  twoSided: boolean;
}

const amount = (raw: unknown) => {
  if (raw === null || raw === undefined || raw === "") return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
};

const levelOf = (value: number, low: number, high: number): HeatmapLevel => {
  if (value < low) return 1;
  if (value > high) return 5;
  if (high === low) return 3;
  return heatmapLevels[Math.min(Math.floor(((value - low) / (high - low)) * 5), 4)]!;
};

const sideLevelOf = (value: number, low: number, high: number): HeatmapLevel => {
  if (value < low) return 1;
  if (value > high) return 5;
  if (value === 0) return 3;
  const isFar = Math.abs(value) > Math.max(-low, high) / 2;
  if (value < 0) return isFar ? 1 : 2;
  return isFar ? 5 : 4;
};

export function heatmapLayout({ data, x, y, value, min, max }: HeatmapOptions): HeatmapLayout {
  const columns = new Set<string>();
  const rows = new Map<string, Map<string, number | undefined>>();
  for (const record of data) {
    const column = String(record[x] ?? "");
    const label = String(record[y] ?? "");
    columns.add(column);
    const cells = rows.get(label) ?? new Map<string, number | undefined>();
    rows.set(label, cells.set(column, amount(record[value])));
  }
  const known = [...rows.values()]
    .flatMap((cells) => [...cells.values()])
    .filter((cell) => cell !== undefined);
  const low = min ?? (known.length ? known.reduce((a, b) => Math.min(a, b)) : undefined);
  const high = max ?? (known.length ? known.reduce((a, b) => Math.max(a, b)) : undefined);
  const twoSided = known.length > 0 && low! < 0 && high! > 0;
  const step = twoSided ? sideLevelOf : levelOf;
  return {
    columns: [...columns],
    rows: [...rows].map(([label, cells]) => ({
      label,
      cells: [...columns].map((column) => {
        const found = cells.get(column);
        return found === undefined
          ? undefined
          : { value: found, level: step(found, low ?? found, high ?? found) };
      }),
    })),
    low: known.length ? low : undefined,
    high: known.length ? high : undefined,
    twoSided,
  };
}
