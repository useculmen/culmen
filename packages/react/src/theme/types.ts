import type { ChangeDetails, ResolvedThemeMode, ThemeMode } from "@culmen/core";
import type { ReactNode } from "react";

export interface ThemeState {
  mode: ThemeMode;
  resolvedMode: ResolvedThemeMode;
  setMode: (mode: ThemeMode, details?: ChangeDetails) => void;
}

export interface ThemeProviderProps {
  mode?: ThemeMode | undefined;
  defaultMode?: ThemeMode | undefined;
  onModeChange?: ((mode: ThemeMode, details: ChangeDetails) => void) | undefined;
  storageKey?: string | null | undefined;
  children: ReactNode;
}
