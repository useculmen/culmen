import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, describe, expect, test } from "vitest";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx", {
  eager: true,
});

const sheets = new Map(
  Object.entries(
    import.meta.glob<string>("../../css/src/*.css", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  ).map(([path, source]) => [path.split("/").pop()!, source]),
);

const imports = (source: string) =>
  [...source.matchAll(/@import "\.\/([^"]+\.css)";/g)].map(([, file]) => file!);

const ordered: string[] = [];
const visit = (file: string) => {
  if (ordered.includes(file)) return;
  for (const dependency of imports(sheets.get(file)!)) visit(dependency);
  ordered.push(file);
};
for (const file of sheets.keys()) visit(file);

const css = (files: string[]) =>
  files.map((file) => sheets.get(file)!.replaceAll(/@import [^;]+;/g, "")).join("\n");

const intended = css(ordered);
const dependencies = css(
  ordered.filter((file) => [...sheets.values()].some((source) => imports(source).includes(file))),
);

const iconButton = css(
  ordered.filter((file) =>
    ["button.css", "icon.css", "tooltip.css", "icon-button.css"].includes(file),
  ),
);

const properties = [
  "position",
  "color",
  "background-color",
  "font-weight",
  "font-size",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-left",
  "border-top-width",
  "border-top-color",
  "border-top-left-radius",
  "height",
  "min-height",
  "width",
  "display",
  "gap",
  "justify-content",
];

const styles = (host: Element) =>
  [...host.querySelectorAll("*")].map((element) => {
    const style = getComputedStyle(element);
    return `${element.tagName.toLowerCase()}.${[...element.classList].join(".")} ${properties.map((p) => style.getPropertyValue(p)).join(" | ")}`;
  });

let dispose: (() => void) | undefined;

const append = (text: string) => {
  const style = document.createElement("style");
  style.dataset.again = "";
  style.textContent = text;
  document.head.append(style);
};

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  for (const style of document.head.querySelectorAll("style[data-again]")) style.remove();
  delete document.body.dataset.mode;
});

describe.each(Object.entries(modules))("%s", (_path, module) => {
  test.each(Object.entries(composeStories(module)) as [string, () => JSX.Element][])(
    "%s keeps its styles when shared stylesheets load again later",
    (_name, Story) => {
      const host = document.createElement("div");
      document.body.append(host);
      dispose = render(() => Story(), host);
      flush();
      append(intended);
      const before = styles(host);
      append(dependencies);
      expect(styles(host)).toEqual(before);
      append(iconButton);
      expect(styles(host)).toEqual(before);
      append(css(["collapsible.css"]));
      expect(styles(host)).toEqual(before);
    },
    60_000,
  );
});
