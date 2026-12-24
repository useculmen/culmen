import { afterEach, expect, test, vi } from "vitest";
import { resolveThemeMode, themeScript, watchTheme } from "./theme.ts";

const run = (script: string, stored: string | null | Error) => {
  const dataset: Record<string, string> = {};
  const localStorage = {
    getItem: (key: string) => {
      if (stored instanceof Error) throw stored;
      return key === "culmen-mode" ? stored : null;
    },
  };
  new Function("localStorage", "document", script)(localStorage, { documentElement: { dataset } });
  return dataset;
};

test("the first-paint script applies a stored light or dark mode", () => {
  expect(run(themeScript(), "dark")).toEqual({ mode: "dark" });
  expect(run(themeScript(), "light")).toEqual({ mode: "light" });
});

test("the first-paint script leaves the system mode and unknown values alone", () => {
  expect(run(themeScript(), "system")).toEqual({});
  expect(run(themeScript(), "sepia")).toEqual({});
  expect(run(themeScript(), null)).toEqual({});
});

test("the first-paint script survives blocked storage", () => {
  expect(run(themeScript(), new Error("denied"))).toEqual({});
});

test("the first-paint script cannot close its own script element", () => {
  expect(themeScript("</script>")).not.toContain("</script>");
});

test("system resolves to the preferred scheme", () => {
  expect(resolveThemeMode("system", true)).toBe("dark");
  expect(resolveThemeMode("system", false)).toBe("light");
  expect(resolveThemeMode("light", true)).toBe("light");
});

afterEach(() => vi.unstubAllGlobals());

test("watchTheme follows the contrast of the device and of the root until it stops", () => {
  const queries = new Map<string, EventTarget>();
  const watched: string[] = [];
  vi.stubGlobal("matchMedia", (query: string) => {
    queries.set(query, new EventTarget());
    return queries.get(query);
  });
  vi.stubGlobal("document", { documentElement: {}, body: null });
  vi.stubGlobal(
    "MutationObserver",
    class {
      observe(_: Element, { attributeFilter = [] }: MutationObserverInit) {
        watched.push(...attributeFilter);
      }
      disconnect() {}
    },
  );
  const changed = vi.fn();
  const stop = watchTheme({ closest: () => null } as unknown as Element, changed);
  const contrast = queries.get("(prefers-contrast: more)")!;
  contrast.dispatchEvent(new Event("change"));
  expect(changed).toHaveBeenCalledTimes(1);
  expect(watched).toContain("data-contrast");
  stop();
  contrast.dispatchEvent(new Event("change"));
  expect(changed).toHaveBeenCalledTimes(1);
});
