"use client";

import {
  browserUrl,
  writeUrlParam,
  type UrlCodec,
  type UrlHistory,
  type UrlSource,
} from "@culmen/core/url-state";
import { useLayoutEffect, useMemo, useSyncExternalStore } from "react";

export interface UrlStateOptions {
  source?: UrlSource | undefined;
  history?: UrlHistory | undefined;
}

interface Writing<T> {
  codec: UrlCodec<T>;
  history: UrlHistory;
}

function createUrlValue<T>(source: UrlSource, key: string) {
  const rawParam = (read = source.read) => new URLSearchParams(read()).get(key);
  const listeners = new Set<() => void>();
  let raw: string | null | undefined;
  let shown: { value: T } | undefined;
  let writing: Writing<T> | undefined;
  const tell = () => {
    for (const listener of listeners) listener();
  };
  const follow = () => {
    const next = rawParam();
    if (next === raw) return;
    raw = next;
    shown = undefined;
    tell();
  };
  const parse = (codec: UrlCodec<T>, read?: UrlSource["read"]) => {
    if (raw === undefined) raw = rawParam(read);
    shown ??= { value: codec.parse(raw) };
    return shown.value;
  };
  return {
    read: parse,
    write: (next: T) => {
      if (!writing) return;
      const { codec, history } = writing;
      raw = codec.serialize(next);
      shown = { value: next };
      tell();
      writeUrlParam(source, key, codec, next, history);
    },
    writeWith: (next: Writing<T>) => {
      writing = next;
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      const stop = source.subscribe(follow);
      follow();
      return () => {
        listeners.delete(listener);
        stop();
      };
    },
  };
}

export function useUrlState<T>(
  key: string,
  codec: UrlCodec<T>,
  { source = browserUrl, history = "replace" }: UrlStateOptions = {},
): [value: T, setValue: (value: T) => void] {
  const state = useMemo(() => createUrlValue<T>(source, key), [source, key]);
  const value = useSyncExternalStore(
    state.subscribe,
    () => state.read(codec),
    () => state.read(codec, source.readOnServer),
  );
  useLayoutEffect(() => state.writeWith({ codec, history }));
  return [value, state.write];
}
