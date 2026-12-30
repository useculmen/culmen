import { culmenCatalogId } from "../../adapters/a2ui-catalog.ts";
import type { A2uiComponent } from "../../adapters/a2ui-messages.ts";
import { a2uiDepthLimit, a2uiNodeLimit } from "../../adapters/a2ui.ts";
import { isRecord, own } from "../../adapters/a2ui-values.ts";
import {
  generativeRoot,
  generativeText,
  parseGenerativeMarkdown,
} from "../../adapters/generative-markdown.ts";
import type { ViewCatalog, ViewComponents } from "./contract.ts";
import { mapSlots } from "./parts.ts";

const identifierOf = (id: string) => (id === "root" ? id : `part${id.replaceAll("/", "_")}`);

const withoutBlankEnds = (text: string) => text.replace(/^(?:[ \t]*\n)+/, "").trimEnd();

export const viewComponents = (response: string, catalog: ViewCatalog): ViewComponents => {
  const { components } = parseGenerativeMarkdown(response, {
    names: new Set(Object.keys(catalog.components)),
    slots: catalog.slots,
  });
  const convert = (written: A2uiComponent): A2uiComponent => {
    const id = identifierOf(written.id);
    if (written.component === generativeText)
      return { id, component: "Markdown", children: withoutBlankEnds(String(written["text"])) };
    const isRoot = written.component === generativeRoot;
    const patterns = isRoot ? ["children"] : (own(catalog.slots ?? {}, written.component) ?? []);
    return {
      ...mapSlots(written, patterns, identifierOf),
      ...(isRoot && { gap: "4" }),
      id,
      component: isRoot ? "Stack" : written.component,
    };
  };
  return Object.fromEntries(
    Object.values(components).map((written) => [identifierOf(written.id), convert(written)]),
  );
};

const attribute = (name: string, value: unknown) =>
  typeof value === "string" && !/["\\\n]/.test(value)
    ? `${name}="${value}"`
    : `${name}={${JSON.stringify(value)}}`;

const tag = (name: string, attributes: readonly string[], inside: string | undefined) => {
  const start = [`<${name}`, ...attributes].join(" ");
  if (inside === undefined) return `${start} />`;
  return inside === "" ? `${start}></${name}>` : `${start}>\n${inside}\n</${name}>`;
};

const partName = (name: string) => name[0]!.toUpperCase() + name.slice(1);

const lengthLimit = 1_000_000;

const isText = (value: unknown) => typeof value === "string";

const isWritable = (component: A2uiComponent, catalog: ViewCatalog) => {
  const { "@accessibility": accessibility, "@catalogId": catalogId, children } = component;
  const patterns = own(catalog.slots ?? {}, component.component) ?? [];
  const held = patterns
    .filter((pattern) => !pattern.includes("/"))
    .map((name) => component[name])
    .filter((value) => value !== undefined);
  return (
    Object.hasOwn(catalog.components, component.component) &&
    (catalogId === undefined || catalogId === culmenCatalogId) &&
    component["@metadata"] === undefined &&
    (accessibility === undefined ||
      (isRecord(accessibility) && Object.keys(accessibility).every((key) => key === "label"))) &&
    held.every((value) => isText(value) || (Array.isArray(value) && value.every(isText))) &&
    (patterns.includes("children") || children === undefined || isText(children))
  );
};

export const viewMarkdown = (
  components: ViewComponents,
  catalog: ViewCatalog,
): string | undefined => {
  if (!Object.values(components).every((component) => isWritable(component, catalog)))
    return undefined;
  let count = 0;
  let length = 0;
  const isTooLarge = () => count > a2uiNodeLimit || length > lengthLimit;
  const all = (ids: unknown, above: readonly string[]) =>
    (Array.isArray(ids) ? ids : [ids])
      .filter((id) => typeof id === "string")
      .map((id) => write(id, above))
      .filter((text) => text !== "")
      .join("\n\n");

  const write = (id: string, above: readonly string[]): string => {
    const component = own(components, id);
    if (!component || above.includes(id) || isTooLarge()) return "";
    count += above.length < a2uiDepthLimit ? 1 : Infinity;
    if (isTooLarge()) return "";
    const inside = [...above, id];
    const { id: _, component: name, children, action, ...given } = component;
    if (name === "Markdown" && typeof children === "string") {
      length += children.length;
      return children;
    }
    if (
      id === "root" &&
      name === "Stack" &&
      Object.keys(given).join("") === "gap" &&
      given["gap"] === "4"
    )
      return all(children, inside);
    const { "@accessibility": accessibility, "@checks": checks, ...props } = given;
    const label = isRecord(accessibility) ? accessibility["label"] : undefined;
    const patterns = own(catalog.slots ?? {}, name) ?? [];
    const parts: string[] = [];
    const attributes: string[] = [];
    for (const [prop, value] of Object.entries(props)) {
      const pattern = patterns.find((slot) => slot === prop || slot.startsWith(`${prop}/*/`));
      const held = pattern?.split("/")[2];
      if (pattern === undefined || (held !== undefined && !Array.isArray(value)))
        attributes.push(attribute(prop, value));
      else if (held === undefined)
        parts.push(tag(`${name}.${partName(prop)}`, [], all(value, inside)));
      else
        for (const item of (value as unknown[]).filter(isRecord)) {
          const { [held]: content, ...fields } = item;
          const written = Object.entries(fields).map(([key, field]) => attribute(key, field));
          length += written.join(" ").length;
          parts.push(
            tag(`${name}.${partName(prop.replace(/s$/, ""))}`, written, all(content, inside)),
          );
        }
    }
    if (label !== undefined) attributes.push(attribute("aria-label", label));
    if (checks !== undefined) attributes.push(attribute("checks", checks));
    if (action !== undefined) attributes.push(attribute("action", action));
    length += attributes.join(" ").length + (typeof children === "string" ? children.length : 0);
    if (typeof children === "string" && !patterns.includes("children"))
      return `${[`<${name}`, ...attributes].join(" ")}>${children}</${name}>`;
    const body = [...(children === undefined ? [] : [all(children, inside)]), ...parts];
    return tag(name, attributes, body.length > 0 ? body.join("\n") : undefined);
  };
  const written = write("root", []);
  return isTooLarge() ? undefined : written;
};
