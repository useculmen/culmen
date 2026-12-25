import "@culmen/tokens/theme.css";
import fieldSpec from "@culmen/core/specs/field";
import { propCases, type ComponentSpec, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export interface FieldContract extends SpecProps<typeof fieldSpec> {
  class?: string;
  label: string;
  description?: string;
  error?: string;
}

export type Render<P = FieldContract> = (props: P, container: HTMLElement) => () => void;

const label = "Email";
const description = "We only use it to reply.";
const error = "Enter an email address, like name@example.com.";

const rootAttributes = new Set(["data-required", "data-disabled", "data-invalid"]);

const ids = (node: Structure): string[] => [
  ...(node.attributes.id === undefined ? [] : [node.attributes.id]),
  ...node.children.flatMap(ids),
];

const renumber = (node: Structure, order: Map<string, string>): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).map(([name, value]) => [
      name,
      value
        .split(" ")
        .map((token) => order.get(token) ?? token)
        .join(" "),
    ]),
  ),
  children: node.children.map((child) => renumber(child, order)),
});

export const uiSdkContract = (
  partAttributes: ReadonlySet<string>,
  dropped: (node: Structure) => boolean,
) => {
  const kept = (node: Structure, root = true): Structure => ({
    ...node,
    attributes: Object.fromEntries(
      Object.entries(node.attributes).filter(
        ([name]) =>
          ["class", "id", "for", "role", "type", "disabled"].includes(name) ||
          name.startsWith("aria-") ||
          (root ? rootAttributes : partAttributes).has(name),
      ),
    ),
    children: node.children.filter((child) => !dropped(child)).map((child) => kept(child, false)),
  });
  return (node: Structure) => {
    const filtered = kept(node);
    return renumber(filtered, new Map(ids(filtered).map((id, index) => [id, `#${index}`])));
  };
};

export function describeField<P extends FieldContract>(
  render: Render<P>,
  spec: ComponentSpec = fieldSpec,
  contract: (node: Structure) => Structure = (node) => node,
  { grouped = false } = {},
) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: P) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.firstElementChild as HTMLElement;
    const named = root.querySelector<HTMLInputElement>("[aria-labelledby]")!;
    return {
      root,
      named,
      control: grouped ? named.querySelector<HTMLInputElement>("input, select")! : named,
    };
  };

  const cases = (base: FieldContract) =>
    [{}, ...propCases(spec)].map(
      (props) => [JSON.stringify(props), { ...base, ...props } as P] as const,
    );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])(`${spec.name} in %s mode`, (mode) => {
    test.each(cases({ label, description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe(`${spec.name} spec conformance`, () => {
    test.each([
      ...cases({ label }),
      ...cases({ label, description }),
      ...cases({ label, description, error }),
    ])("renders the markup in the spec with %s", (_, props) => {
      const { root } = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("exposes the data attribute of every prop", () => {
      const on = Object.entries(spec.props).filter(([, { type }]) => type === "boolean");
      const { root } = mount({
        label,
        ...Object.fromEntries(on.map(([name]) => [name, true])),
      } as P);
      const attributes = Object.values(spec.markup.attributes)
        .flat()
        .map((target) => (typeof target === "string" ? target : target.name))
        .filter((name) => name.startsWith("data-"));
      for (const attribute of attributes)
        expect(root.closest(`[${attribute}]`) ?? root.querySelector(`[${attribute}]`)).not.toBe(
          null,
        );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({ label } as P).control);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe(`${spec.name} behavior`, () => {
    test("names the control with its label and describes it with help text, then the error", () => {
      const { control, named } = mount({ label, description, error } as P);
      expect([...control.labels!].map((element) => element.textContent)).toEqual([label]);
      const labelledBy = named.getAttribute("aria-labelledby")!;
      expect(document.getElementById(labelledBy)!.textContent).toBe(label);
      const describedBy = control.getAttribute("aria-describedby")!.split(" ");
      expect(describedBy.map((id) => document.getElementById(id)!.textContent)).toEqual([
        description,
        error,
      ]);
    });

    test("references no help text or error that is not shown", () => {
      expect(mount({ label } as P).control.hasAttribute("aria-describedby")).toBe(false);
    });

    test("passes its state props to the control", () => {
      const required = "required" in spec.props;
      const { control } = mount({
        label,
        ...(required ? { required } : {}),
        disabled: true,
        invalid: true,
      } as P);
      expect(control.matches(':required, [aria-required="true"]')).toBe(required);
      expect(control.matches(":disabled")).toBe(true);
      expect(control.getAttribute("aria-invalid")).toBe("true");
    });

    test("gives each field its own control id", () => {
      const first = mount({ label } as P).control;
      const second = mount({ label } as P).control;
      expect(first.id).not.toBe(second.id);
    });

    test("forwards class to the root", () => {
      const { root } = mount({ label, class: "app-field" } as P);
      expect(root.classList.contains("app-field")).toBe(true);
    });
  });
}
