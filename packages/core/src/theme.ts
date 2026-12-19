export const themeModes = ["system", "light", "dark"] as const;

export type ThemeMode = (typeof themeModes)[number];

export type ResolvedThemeMode = Exclude<ThemeMode, "system">;

export const themeStorageKey = "culmen-mode";

export const isThemeMode = (value: unknown): value is ThemeMode =>
  themeModes.includes(value as ThemeMode);

export const resolveThemeMode = (mode: ThemeMode, prefersDark: boolean): ResolvedThemeMode =>
  mode === "system" ? (prefersDark ? "dark" : "light") : mode;

export const applyThemeMode = (root: HTMLElement, mode: ThemeMode): void => {
  if (mode === "system") delete root.dataset["mode"];
  else root.dataset["mode"] = mode;
};

export const themeScript = (storageKey: string = themeStorageKey): string =>
  `(function(){try{var m=localStorage.getItem(${JSON.stringify(storageKey).replaceAll("<", "\\u003c")});if(m==="light"||m==="dark")document.documentElement.dataset.mode=m}catch(e){}})()`;
