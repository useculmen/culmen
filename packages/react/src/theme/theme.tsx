"use client";

import {
  applyThemeMode,
  createChange,
  isThemeMode,
  resolveThemeMode,
  themeStorageKey,
  type ThemeMode,
} from "@culmen/core";
import {
  createContext,
  use,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { ThemeProviderProps, ThemeState } from "./types.ts";

const Theme = createContext<ThemeState>({
  mode: "system",
  resolvedMode: "light",
  setMode: () => {},
});

const read = (key: string | null) => {
  try {
    const stored = key === null ? null : globalThis.localStorage?.getItem(key);
    return isThemeMode(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
};

const readOnce = (key: string | null) => {
  let found: { mode: ThemeMode | undefined } | undefined;
  return () => (found ??= { mode: read(key) }).mode;
};

const write = (key: string | null, mode: ThemeMode) => {
  try {
    if (key !== null) localStorage.setItem(key, mode);
  } catch {}
};

const never = () => () => {};

const darkQuery = "(prefers-color-scheme: dark)";

const followDark = (listener: () => void) => {
  const query = matchMedia(darkQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

const prefersDarkNow = () => matchMedia(darkQuery).matches;

interface Choice extends Pick<ThemeProviderProps, "onModeChange"> {
  storageKey: string | null;
}

function createChoice(choose: (mode: ThemeMode) => void) {
  let current: Choice = { storageKey: null };
  let requests = 0;
  const setMode: ThemeState["setMode"] = (next, details = createChange("imperative")) => {
    const request = ++requests;
    current.onModeChange?.(next, details);
    if (details.canceled || request !== requests) return;
    choose(next);
    write(current.storageKey, next);
  };
  return {
    setMode,
    follow: (next: Choice) => {
      current = next;
    },
  };
}

export function ThemeProvider({
  mode: given,
  defaultMode = "system",
  onModeChange,
  storageKey = themeStorageKey,
  children,
}: ThemeProviderProps) {
  const [chosen, setChosen] = useState<ThemeMode>();
  const [{ follow, setMode }] = useState(() => createChoice(setChosen));
  const readStored = useMemo(() => readOnce(storageKey), [storageKey]);
  const stored = useSyncExternalStore(never, readStored, () => undefined);
  const prefersDark = useSyncExternalStore(followDark, prefersDarkNow, () => false);
  const mode = given ?? chosen ?? stored ?? defaultMode;
  useInsertionEffect(() => follow({ onModeChange, storageKey }));
  useLayoutEffect(() => {
    applyThemeMode(
      document.documentElement,
      given ?? chosen ?? stored ?? read(storageKey) ?? defaultMode,
    );
  }, [given, chosen, stored, storageKey, defaultMode]);
  const resolvedMode = resolveThemeMode(mode, prefersDark);
  const theme = useMemo(() => ({ mode, resolvedMode, setMode }), [mode, resolvedMode, setMode]);
  return <Theme value={theme}>{children}</Theme>;
}

export function useTheme(): ThemeState {
  return use(Theme);
}
