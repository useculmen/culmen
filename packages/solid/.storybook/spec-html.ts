import type { ComponentSpec, MarkupAttribute } from "@culmen/core";

const indent = (element: Element, depth = 0): string => {
  const pad = "  ".repeat(depth);
  const holdsText = [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
  );
  if (element.children.length === 0 || holdsText || element.localName === "pre")
    return pad + element.outerHTML;
  const shell = (element.cloneNode() as Element).outerHTML;
  const end = `</${element.localName}>`;
  return [
    pad + shell.slice(0, -end.length),
    ...[...element.children].map((child) => indent(child, depth + 1)),
    pad + end,
  ].join("\n");
};

export const specStylesheet = ({ name }: ComponentSpec) =>
  `${name.replaceAll(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase()}.css`;

const withSprite = (body: HTMLElement) => {
  for (const use of body.querySelectorAll("use"))
    use.setAttribute("href", `/sprite.svg${use.getAttribute("href")}`);
  return [...body.children].map((root) => indent(root).replaceAll('=""', "")).join("\n");
};

const parse = (html: string) => new DOMParser().parseFromString(html, "text/html").body;

export const specHtmlWithoutScript = ({ markup }: ComponentSpec) =>
  markup.withoutScript && withSprite(parse(markup.withoutScript));

export const specHtml = ({ markup, props }: ComponentSpec, args: Record<string, unknown>) => {
  const body = parse(markup.html);
  const root = body.firstElementChild!;
  for (const [name, prop] of Object.entries(props)) {
    const value = args[name] ?? prop.default;
    const targets: readonly MarkupAttribute[] = [markup.attributes[name] ?? []].flat();
    for (const target of targets) {
      const attribute = typeof target === "string" ? target : target.name;
      const elements = typeof target === "string" ? [root] : body.querySelectorAll(target.on);
      for (const element of elements) {
        if (prop.type !== "boolean") element.setAttribute(attribute, String(value));
        else if (value)
          element.setAttribute(attribute, attribute.startsWith("aria-") ? "true" : "");
      }
    }
  }
  for (const [name, selector] of Object.entries(markup.slots)) {
    const value = args[name];
    body.querySelector(selector)!.textContent = typeof value === "string" ? value : "…";
  }
  return withSprite(body);
};
