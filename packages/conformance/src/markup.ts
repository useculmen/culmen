import type { ComponentSpec, MarkupAttribute } from "@culmen/core";
import * as icons from "@culmen/icons";
import * as fileTypeIcons from "@culmen/icons/file-types";

const references = ["for", "aria-describedby", "aria-labelledby", "aria-controls"];

let renders = 0;

export const renderMarkup = (spec: ComponentSpec) => (props: object, container: HTMLElement) => {
  const template = document.createElement("template");
  template.innerHTML = spec.markup.html;
  const root = template.content.firstElementChild as HTMLElement;
  const part = (selector?: string) =>
    selector === undefined || root.matches(selector) ? root : root.querySelector(selector)!;
  const parts = (selector: string) =>
    root.matches(selector) ? [root] : [...root.querySelectorAll(selector)];
  const given: Record<string, unknown> = { ...props };
  for (const [name, prop] of Object.entries(spec.props)) {
    const value = given[name] ?? prop.default;
    const targets: readonly MarkupAttribute[] = [spec.markup.attributes[name] ?? []].flat();
    for (const target of targets) {
      const attribute = typeof target === "string" ? target : target.name;
      for (const element of typeof target === "string" ? [root] : parts(target.on)) {
        if (prop.type !== "boolean") element.setAttribute(attribute, String(value));
        else if (value)
          element.setAttribute(attribute, attribute.startsWith("aria-") ? "true" : "");
      }
    }
  }
  for (const [name, selector] of Object.entries(spec.markup.slots)) {
    const value = given[name];
    if (value === undefined) part(selector).remove();
    else part(selector).textContent = String(value);
  }
  const forward = part(spec.markup.forward);
  for (const [name, value] of Object.entries(given)) {
    if (name in spec.props || name in spec.markup.slots) continue;
    if (name === "class") root.classList.add(String(value));
    else if (typeof value === "function")
      forward.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    else forward.setAttribute(name, String(value));
  }
  const prefix = `culmen-markup-${++renders}-`;
  const ids = new Set<string>();
  for (const element of [root, ...root.querySelectorAll("[id]")]) {
    if (!element.id) continue;
    ids.add(element.id);
    element.id = prefix + element.id;
  }
  for (const element of [root, ...root.querySelectorAll("a[href^='#']")]) {
    const target = element.getAttribute("href")?.slice(1);
    if (target && ids.has(target)) element.setAttribute("href", `#${prefix}${target}`);
  }
  for (const element of [root, ...root.querySelectorAll("*")]) {
    for (const attribute of references) {
      const value = element.getAttribute(attribute);
      if (value === null) continue;
      const kept = value.split(" ").filter((id) => ids.has(id));
      if (kept.length === 0) element.removeAttribute(attribute);
      else element.setAttribute(attribute, kept.map((id) => prefix + id).join(" "));
    }
  }
  container.append(root);
  return () => root.remove();
};

export interface Structure {
  tag: string;
  attributes: Record<string, string>;
  children: Structure[];
  text: string | null;
}

await Promise.all([icons.loadIcon("close"), icons.loadIcon("file-type-other")]);

const shape = (paths: readonly (string | null | undefined)[]) => paths.join("|");

const namesByShape = new Map(
  Object.values({ ...icons, ...fileTypeIcons }).flatMap((icon) =>
    typeof icon === "object" && "paths" in icon
      ? [
          [
            shape(icon.paths.flatMap(({ d, stroke, fill }) => [d, stroke, fill])),
            icon.name,
          ] as const,
        ]
      : [],
  ),
);

const importedIcon = (element: Element) =>
  element.matches("svg.culmen-icon")
    ? namesByShape.get(
        shape(
          [...element.querySelectorAll("path")].flatMap((path) =>
            ["d", "stroke", "fill"].map((name) => path.getAttribute(name)),
          ),
        ),
      )
    : undefined;

export const drawnIcon = (root: Element | null | undefined) => {
  const svg = root?.closest("svg.culmen-icon") ?? root?.querySelector("svg.culmen-icon");
  const href = svg?.querySelector("use")?.getAttribute("href");
  return href ? href.split("#")[1] : svg ? importedIcon(svg) : undefined;
};

const namedUse = (name: string): Structure => ({
  tag: "use",
  attributes: { href: `#${name}` },
  children: [],
  text: "",
});

export const structure = (root: Element): Structure => {
  const ids = new Map(
    [root, ...root.querySelectorAll("[id]")]
      .filter((element) => element.id)
      .map((element, index) => [element.id, `#${index}`]),
  );
  const normalize = (tag: string, name: string, value: string) =>
    tag === "use"
      ? value.slice(value.indexOf("#"))
      : name === "href" && ids.has(value.slice(1))
        ? ids.get(value.slice(1))!
        : name === "id" || references.includes(name)
          ? value
              .split(" ")
              .map((id) => ids.get(id) ?? id)
              .join(" ")
          : value;
  const walk = (element: Element): Structure => {
    const icon = importedIcon(element);
    const isLiveByRole = element.matches("[role='status'], [role='alert'], [role='log']");
    return {
      tag: element.localName,
      attributes: Object.fromEntries(
        [...element.attributes]
          .filter(({ name }) => icon === undefined || name !== "viewBox")
          .filter(({ name }) => name !== "aria-live" || !isLiveByRole)
          .map(({ name, value }) => [
            name,
            name === "aria-live" ? "live" : normalize(element.localName, name, value),
          ]),
      ),
      children: icon === undefined ? [...element.children].map(walk) : [namedUse(icon)],
      text: element.children.length === 0 ? element.textContent : null,
    };
  };
  return walk(root);
};
