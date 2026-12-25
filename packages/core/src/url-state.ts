import type { DataTableSort } from "./data-table.ts";
import { isCompleteFilter, isFilterOperator, type GridFilter } from "./filter.ts";

export interface UrlCodec<T> {
  parse: (raw: string | null) => T;
  serialize: (value: T) => string | null;
}

export const urlText = (fallback: string | null = null): UrlCodec<string | null> => ({
  parse: (raw) => raw ?? fallback,
  serialize: (value) => (value === fallback ? null : value),
});

export const urlInteger = (fallback: number): UrlCodec<number> => ({
  parse: (raw) => {
    const value = raw !== null && /^-?\d+$/.test(raw) ? Number(raw) : Number.NaN;
    return Number.isSafeInteger(value) ? value : fallback;
  },
  serialize: (value) => (value === fallback ? null : String(value)),
});

export const urlFlag: UrlCodec<boolean> = {
  parse: (raw) => raw === "1",
  serialize: (value) => (value ? "1" : null),
};

const decode = (item: string) => {
  try {
    return decodeURIComponent(item);
  } catch {
    return item;
  }
};

export const urlList: UrlCodec<string[]> = {
  parse: (raw) => (raw ? raw.split(",").map(decode) : []),
  serialize: (value) => (value.length === 0 ? null : value.map(encodeURIComponent).join(",")),
};

export const urlSort: UrlCodec<DataTableSort | null> = {
  parse: (raw) => {
    const descending = raw?.startsWith("-") ?? false;
    const key = descending ? raw!.slice(1) : raw;
    return key ? { key, direction: descending ? "descending" : "ascending" } : null;
  },
  serialize: (value) =>
    value === null ? null : `${value.direction === "descending" ? "-" : ""}${value.key}`,
};

export const urlRange: UrlCodec<readonly [string, string] | null> = {
  parse: (raw) => {
    const parts = raw?.split("..") ?? [];
    return parts.length === 2 && parts[0] && parts[1] ? [parts[0], parts[1]] : null;
  },
  serialize: (value) => (value === null ? null : `${value[0]}..${value[1]}`),
};

export const urlFilters: UrlCodec<GridFilter[]> = {
  parse: (raw) =>
    (raw?.split(";") ?? []).flatMap((clause) => {
      const [key = "", operator = "", values] = clause.split(":");
      if (!isFilterOperator(operator)) return [];
      const filter: GridFilter = {
        key: decode(key),
        operator,
        values: values === undefined ? [] : values.split(",").map(decode),
      };
      return isCompleteFilter(filter) ? [filter] : [];
    }),
  serialize: (filters) => {
    const clauses = filters
      .filter(isCompleteFilter)
      .map(({ key, operator, values }) =>
        [
          encodeURIComponent(key),
          operator,
          ...(values.length === 0 ? [] : [values.map(encodeURIComponent).join(",")]),
        ].join(":"),
      );
    return clauses.length === 0 ? null : clauses.join(";");
  },
};

export const urlWidths: UrlCodec<Record<string, number>> = {
  parse: (raw) =>
    Object.fromEntries(
      (raw?.split(",") ?? []).flatMap((item) => {
        const [key = "", width = ""] = item.split(":");
        const value = /^\d+(\.\d+)?$/.test(width) ? Number(width) : 0;
        return key && value > 0 ? [[decode(key), value]] : [];
      }),
    ),
  serialize: (widths) =>
    Object.entries(widths)
      .map(([key, width]) => `${encodeURIComponent(key)}:${width}`)
      .join(",") || null,
};

export type UrlHistory = "push" | "replace";

export type LinkPress = Pick<
  MouseEvent,
  "defaultPrevented" | "button" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "preventDefault"
>;

export interface UrlLink {
  href: string;
  onClick: (event: LinkPress) => void;
}

export interface UrlSource {
  read: () => string;
  readOnServer?: () => string;
  write: (search: string, history: UrlHistory) => void;
  subscribe: (listener: () => void) => () => void;
}

const listeners = new Set<() => void>();

export const browserUrl: UrlSource = {
  read: () => globalThis.location?.search ?? "",
  readOnServer: () => "",
  write: (search, history) => {
    const { location, history: entries } = globalThis;
    if (!location || !entries) return;
    const url = `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
    if (history === "push") entries.pushState(entries.state, "", url);
    else entries.replaceState(entries.state, "", url);
    for (const listener of listeners) listener();
  },
  subscribe: (listener) => {
    listeners.add(listener);
    globalThis.addEventListener?.("popstate", listener);
    return () => {
      listeners.delete(listener);
      globalThis.removeEventListener?.("popstate", listener);
    };
  },
};

const readStorage = (key: string) => {
  try {
    return globalThis.localStorage?.getItem(key) ?? "";
  } catch {
    return "";
  }
};

const storageListeners = new Map<string, Set<() => void>>();

export const browserStorage = (key: string): UrlSource => ({
  read: () => readStorage(key),
  readOnServer: () => "",
  write: (search) => {
    try {
      globalThis.localStorage?.setItem(key, search);
    } catch {
      return;
    }
    for (const listener of storageListeners.get(key) ?? []) listener();
  },
  subscribe: (listener) => {
    const listening = storageListeners.get(key) ?? new Set();
    storageListeners.set(key, listening.add(listener));
    const follow = (event: StorageEvent) => {
      if (event.key === key || event.key === null) listener();
    };
    globalThis.addEventListener?.("storage", follow);
    return () => {
      listening.delete(listener);
      globalThis.removeEventListener?.("storage", follow);
    };
  },
});

export const readUrlParam = <T>(source: UrlSource, key: string, codec: UrlCodec<T>): T =>
  codec.parse(new URLSearchParams(source.read()).get(key));

export const withUrlParam = <T>(
  search: string,
  key: string,
  codec: UrlCodec<T>,
  value: T,
): string => {
  const params = new URLSearchParams(search);
  const raw = codec.serialize(value);
  if (raw === null) params.delete(key);
  else params.set(key, raw);
  return params.toString();
};

export const writeUrlParam = <T>(
  source: UrlSource,
  key: string,
  codec: UrlCodec<T>,
  value: T,
  history: UrlHistory = "replace",
): void => {
  const search = source.read();
  const next = withUrlParam(search, key, codec, value);
  if (next !== new URLSearchParams(search).toString()) source.write(next, history);
};

export const opensHere = (event: LinkPress): boolean =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;
