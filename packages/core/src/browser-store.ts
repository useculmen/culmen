import { browserStorage } from "./url-state.ts";

export interface BrowserStore<T> {
  read: () => T;
  readOnServer: () => T;
  write: (value: T) => boolean;
  clear: () => void;
  subscribe: (listener: () => void) => () => void;
}

export interface BrowserStoreOptions<T> {
  fallback: () => T;
  accept: (saved: unknown) => boolean;
  storage?: "local" | "session";
}

const stores = new Map<string, Set<() => void>>();

export const browserStore = <T>(
  key: string,
  { fallback, accept, storage = "local" }: BrowserStoreOptions<T>,
): BrowserStore<T> => {
  const area = () => globalThis[`${storage}Storage`];
  const name = `${storage}:${key}`;
  let initial: { value: T } | undefined;
  let last: { text: string | null; value: T } | undefined;

  const fallen = () => (initial ??= { value: fallback() }).value;

  const savedText = () => {
    try {
      return area()?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };

  const valueOf = (text: string | null) => {
    if (text === null) return fallen();
    try {
      const saved: unknown = JSON.parse(text);
      return accept(saved) ? (saved as T) : fallen();
    } catch {
      return fallen();
    }
  };

  const change = (act: (saved: Storage) => void) => {
    try {
      const saved = area();
      if (!saved) return false;
      act(saved);
    } catch {
      return false;
    }
    for (const listener of stores.get(name) ?? []) listener();
    return true;
  };

  return {
    read: () => {
      const text = savedText();
      if (last?.text !== text) last = { text, value: valueOf(text) };
      return last.value;
    },
    readOnServer: fallen,
    write: (value) => {
      const text: string | undefined = JSON.stringify(value);
      return text !== undefined && change((saved) => saved.setItem(key, text));
    },
    clear: () => void change((saved) => saved.removeItem(key)),
    subscribe: (listener) => {
      const listening = stores.get(name) ?? new Set();
      stores.set(name, listening.add(listener));
      const unfollow = browserStorage(key).subscribe(listener);
      return () => {
        listening.delete(listener);
        unfollow();
      };
    },
  };
};
