import type { UrlSource } from "@culmen/core/url-state";

const listeners = new Set<() => void>();

export const hashUrl: UrlSource = {
  read: () => globalThis.location?.hash.slice(1) ?? "",
  write: (search, mode) => {
    const { location, history } = globalThis;
    if (!location || !history) return;
    const url = `${location.pathname}${location.search}${search ? `#${search}` : ""}`;
    if (mode === "push") history.pushState(history.state, "", url);
    else history.replaceState(history.state, "", url);
    for (const listener of listeners) listener();
  },
  subscribe: (listener) => {
    listeners.add(listener);
    addEventListener("hashchange", listener);
    return () => {
      listeners.delete(listener);
      removeEventListener("hashchange", listener);
    };
  },
};

export const hashLink = (values: Record<string, string | null>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  return `#${params}`;
};

export const clearHash = () => hashUrl.write("", "replace");
