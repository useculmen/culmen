import { createContext, createEffect, createSignal, onSettled, useContext } from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { sharedConfig } from "solid-js/internal";
import {
  applyThemeMode,
  createChange,
  isThemeMode,
  resolveThemeMode,
  themeStorageKey,
  type ChangeDetails,
  type ResolvedThemeMode,
  type ThemeMode,
} from "@culmen/core";

export interface ThemeState {
  mode: () => ThemeMode;
  resolvedMode: () => ResolvedThemeMode;
  setMode: (mode: ThemeMode, details?: ChangeDetails) => void;
}

const Theme = createContext<ThemeState>({
  mode: () => "system",
  resolvedMode: () => "light",
  setMode: () => {},
});

export interface ThemeProviderProps {
  mode?: ThemeMode;
  defaultMode?: ThemeMode;
  onModeChange?: (mode: ThemeMode, details: ChangeDetails) => void;
  storageKey?: string | null;
  children: JSX.Element;
}

const read = (key: string | null) => {
  try {
    const stored = key === null ? null : globalThis.localStorage?.getItem(key);
    return isThemeMode(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
};

const write = (key: string | null, mode: ThemeMode) => {
  try {
    if (key !== null) localStorage.setItem(key, mode);
  } catch {}
};

export function ThemeProvider(props: ThemeProviderProps) {
  const storageKey = () => (props.storageKey === undefined ? themeStorageKey : props.storageKey);
  const [chosen, setChosen] = createSignal<ThemeMode | undefined>(() => read(storageKey()));
  const [isLocal, setLocal] = createSignal(!(isServer || sharedConfig.hydrating));
  const [prefersDark, setPrefersDark] = createSignal(false);
  const initial = () => props.defaultMode ?? "system";
  const applied = () => props.mode ?? chosen() ?? initial();
  const mode = () => (isLocal() ? applied() : (props.mode ?? initial()));
  let requests = 0;
  onSettled(() => {
    setLocal(true);
    const query = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setPrefersDark(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  });
  createEffect(applied, (next) => applyThemeMode(document.documentElement, next));
  return (
    <Theme
      value={{
        mode,
        resolvedMode: () => resolveThemeMode(mode(), prefersDark()),
        setMode: (next, details = createChange("imperative")) => {
          const request = ++requests;
          props.onModeChange?.(next, details);
          if (details.canceled || request !== requests) return;
          setChosen(next);
          write(storageKey(), next);
        },
      }}
    >
      {props.children}
    </Theme>
  );
}

export function useTheme(): ThemeState {
  return useContext(Theme);
}
