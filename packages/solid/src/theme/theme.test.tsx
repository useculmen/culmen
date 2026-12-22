import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import type { ThemeMode } from "@culmen/core";
import { afterEach, expect, test, vi } from "vitest";
import { ThemeProvider, useTheme, type ThemeState } from "./theme.tsx";

let dispose: (() => void) | undefined;
let theme!: ThemeState;

function Capture() {
  theme = useTheme();
  return <output>{theme.resolvedMode()}</output>;
}

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  delete document.documentElement.dataset.mode;
  localStorage.clear();
});

const mode = () => document.documentElement.dataset.mode;

test("starts from the stored mode and applies it to the document root", () => {
  localStorage.setItem("culmen-mode", "dark");
  dispose = render(
    () => (
      <ThemeProvider>
        <Capture />
      </ThemeProvider>
    ),
    document.body,
  );
  flush();
  expect(theme.mode()).toBe("dark");
  expect(mode()).toBe("dark");
  expect(document.querySelector("output")!.textContent).toBe("dark");
});

test("setMode applies, stores and reports the mode, and system clears it", () => {
  const onModeChange = vi.fn();
  dispose = render(
    () => (
      <ThemeProvider defaultMode="light" onModeChange={onModeChange}>
        <Capture />
      </ThemeProvider>
    ),
    document.body,
  );
  flush();
  expect(mode()).toBe("light");
  theme.setMode("dark");
  flush();
  expect(mode()).toBe("dark");
  expect(localStorage.getItem("culmen-mode")).toBe("dark");
  expect(onModeChange).toHaveBeenCalledWith("dark", expect.anything());
  theme.setMode("system");
  flush();
  expect(mode()).toBeUndefined();
  expect(document.querySelector("output")!.textContent).toBe(
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
});

test("a controlled mode wins over the stored one and storage can be turned off", () => {
  localStorage.setItem("culmen-mode", "dark");
  const [controlled, setControlled] = createSignal<ThemeMode>("light");
  dispose = render(
    () => (
      <ThemeProvider mode={controlled()} storageKey={null}>
        <Capture />
      </ThemeProvider>
    ),
    document.body,
  );
  flush();
  expect(mode()).toBe("light");
  theme.setMode("system");
  flush();
  expect(mode()).toBe("light");
  expect(localStorage.getItem("culmen-mode")).toBe("dark");
  setControlled("dark");
  flush();
  expect(mode()).toBe("dark");
});

test("onModeChange can refuse a mode or choose another one", () => {
  dispose = render(
    () => (
      <ThemeProvider
        defaultMode="light"
        onModeChange={(next, details) => {
          if (next === "system") theme.setMode("dark");
          if (next === "light") details.cancel();
        }}
      >
        <Capture />
      </ThemeProvider>
    ),
    document.body,
  );
  flush();
  theme.setMode("system");
  flush();
  expect(theme.mode()).toBe("dark");
  theme.setMode("light");
  flush();
  expect(theme.mode()).toBe("dark");
  expect(localStorage.getItem("culmen-mode")).toBe("dark");
});
