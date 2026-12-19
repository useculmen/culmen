import { expect, test } from "vitest";
import { resolveThemeMode, themeScript } from "./theme.ts";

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
