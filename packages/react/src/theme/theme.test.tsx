import type { ThemeMode } from "@culmen/core";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ThemeProvider, useTheme, type ThemeProviderProps } from "./index.ts";

const modes = ["system", "light", "dark"] as const;

function Buttons() {
  const { mode, resolvedMode, setMode } = useTheme();
  return (
    <>
      <output>{`${mode} ${resolvedMode}`}</output>
      {modes.map((name) => (
        <button key={name} type="button" onClick={() => setMode(name)}>
          {name}
        </button>
      ))}
    </>
  );
}

const show = (props: Omit<ThemeProviderProps, "children"> = {}) =>
  onTestFinished(
    mount(
      <ThemeProvider {...props}>
        <Buttons />
      </ThemeProvider>,
      document.body,
    ),
  );

afterEach(() => {
  delete document.documentElement.dataset["mode"];
  localStorage.clear();
});

const applied = () => document.documentElement.dataset["mode"];
const shown = () => document.querySelector("output")!.textContent;
const choose = (mode: ThemeMode) =>
  flushSync(() =>
    [...document.querySelectorAll("button")].find((one) => one.textContent === mode)!.click(),
  );

test("starts from the stored mode and applies it to the document root", () => {
  localStorage.setItem("culmen-mode", "dark");
  show();
  expect([shown(), applied()]).toEqual(["dark dark", "dark"]);
});

test("setMode applies, stores and reports the mode, and system clears it", () => {
  const onModeChange = vi.fn();
  show({ defaultMode: "light", onModeChange });
  expect(applied()).toBe("light");
  choose("dark");
  expect([applied(), localStorage.getItem("culmen-mode")]).toEqual(["dark", "dark"]);
  expect(onModeChange).toHaveBeenCalledWith("dark", expect.anything());
  choose("system");
  expect(applied()).toBeUndefined();
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  expect(shown()).toBe(`system ${system}`);
});

test("a controlled mode wins over the stored one and storage can be turned off", () => {
  localStorage.setItem("culmen-mode", "dark");
  const { dispose, set } = mountWith<ThemeMode>(
    "light",
    (mode) => (
      <ThemeProvider mode={mode} storageKey={null}>
        <Buttons />
      </ThemeProvider>
    ),
    document.body,
  );
  onTestFinished(dispose);
  expect(applied()).toBe("light");
  choose("system");
  expect([applied(), localStorage.getItem("culmen-mode")]).toEqual(["light", "dark"]);
  set("dark");
  expect(applied()).toBe("dark");
});

test("onModeChange can refuse a mode or choose another one", () => {
  show({
    defaultMode: "light",
    onModeChange: (next, details) => {
      if (next === "system") choose("dark");
      if (next === "light") details.cancel();
    },
  });
  choose("system");
  expect(applied()).toBe("dark");
  choose("light");
  expect([applied(), localStorage.getItem("culmen-mode")]).toEqual(["dark", "dark"]);
});

test("a page from the server keeps the mode that the script in its head applied", async () => {
  localStorage.setItem("culmen-mode", "dark");
  document.documentElement.dataset["mode"] = "dark";
  const app = (
    <ThemeProvider>
      <Buttons />
    </ThemeProvider>
  );
  const main = document.body.appendChild(document.createElement("main"));
  main.innerHTML = renderToString(app);
  expect(shown()).toBe("system light");
  const seen: unknown[] = [];
  const observer = new MutationObserver(() => seen.push(applied()));
  observer.observe(document.documentElement, { attributeFilter: ["data-mode"] });
  const onRecoverableError = vi.fn();
  const root = hydrateRoot(main, app, { onRecoverableError });
  onTestFinished(() => {
    observer.disconnect();
    root.unmount();
    main.remove();
  });
  await expect.poll(shown).toBe("dark dark");
  expect(applied()).toBe("dark");
  expect(seen.filter((mode) => mode !== "dark")).toEqual([]);
  expect(onRecoverableError).not.toHaveBeenCalled();
});

function Darken() {
  const { setMode } = useTheme();
  useLayoutEffect(() => setMode("dark"), [setMode]);
  return null;
}

test("reports and stores a mode that a child sets in its first layout effect", () => {
  const onModeChange = vi.fn();
  onTestFinished(
    mount(
      <ThemeProvider onModeChange={onModeChange}>
        <Darken />
      </ThemeProvider>,
      document.body,
    ),
  );
  expect(onModeChange).toHaveBeenCalledExactlyOnceWith("dark", expect.anything());
  expect(localStorage.getItem("culmen-mode")).toBe("dark");
});

test("reads the stored mode once", () => {
  const { dispose, set } = mountWith<ThemeMode>(
    "light",
    (defaultMode) => (
      <ThemeProvider defaultMode={defaultMode}>
        <Buttons />
      </ThemeProvider>
    ),
    document.body,
  );
  onTestFinished(dispose);
  localStorage.setItem("culmen-mode", "dark");
  set("system");
  expect(shown()).toMatch(/^system/);
});
