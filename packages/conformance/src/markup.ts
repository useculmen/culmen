import type { ComponentSpec } from "@culmen/core";

export const renderMarkup =
  (spec: ComponentSpec) => (props: { children: string }, container: HTMLElement) => {
    const template = document.createElement("template");
    template.innerHTML = spec.markup.html;
    const root = template.content.firstElementChild as HTMLElement;
    const given: Record<string, unknown> = props;
    for (const [name, prop] of Object.entries(spec.props)) {
      const value = given[name] ?? prop.default;
      for (const attribute of [spec.markup.attributes[name] ?? []].flat()) {
        if (prop.type !== "boolean") root.setAttribute(attribute, String(value));
        else if (value) root.setAttribute(attribute, attribute.startsWith("aria-") ? "true" : "");
      }
    }
    for (const [name, value] of Object.entries(given)) {
      if (name === "children" || name in spec.props) continue;
      if (name === "class") root.classList.add(String(value));
      else if (typeof value === "function")
        root.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
      else root.setAttribute(name, String(value));
    }
    root.querySelector(spec.markup.label)!.textContent = props.children;
    container.append(root);
    return () => root.remove();
  };

export interface Structure {
  tag: string;
  attributes: Record<string, string>;
  children: Structure[];
  text: string | null;
}

export const structure = (element: Element): Structure => ({
  tag: element.localName,
  attributes: Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value])),
  children: [...element.children].map(structure),
  text: element.children.length === 0 ? element.textContent : null,
});
