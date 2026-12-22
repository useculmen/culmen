import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/range-slider";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface RangeSliderContract extends SpecProps<typeof spec> {
  class?: string;
  label: string;
  description?: string;
  error?: string;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: [number, number]) => void;
}

export type Render = (props: RangeSliderContract, container: HTMLElement) => () => void;

const label = "Price";
const description = "Per night, before taxes.";
const error = "Widen the range to see results.";

const cases = (base: Partial<RangeSliderContract>) =>
  [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), { ...base, ...props }] as const);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "value"),
  ),
  children: node.children.map(contract),
  text: node.tag === "output" ? null : node.text,
});

const text = (ids: string) => ids.split(" ").map((id) => document.getElementById(id)!.textContent);

export function describeRangeSlider(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<RangeSliderContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, ...props }, host));
    const root = host.firstElementChild as HTMLFieldSetElement;
    const [start, end] = [...root.querySelectorAll("input")] as [
      HTMLInputElement,
      HTMLInputElement,
    ];
    return { root, start, end, output: root.querySelector("output")! };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("RangeSlider in %s mode", (mode) => {
    test.each(cases({ description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      expect((await axe.run(document.body)).violations.map(({ id }) => id)).toEqual([]);
    });
  });

  describe("RangeSlider spec conformance", () => {
    test.each([...cases({}), ...cases({ description }), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ label, ...props }, expected));
        expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
      },
    );

    test("exposes every documented data attribute", () => {
      const { root } = mount({ disabled: true, invalid: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().start);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("RangeSlider behavior", () => {
    test("names the group and each thumb, and describes the group with help text, then the error", () => {
      const { root, start, end } = mount({ description, error });
      expect(text(root.getAttribute("aria-labelledby")!)).toEqual([label]);
      expect(text(root.getAttribute("aria-describedby")!)).toEqual([description, error]);
      expect([start, end].map((input) => input.getAttribute("aria-label"))).toEqual([
        "Minimum",
        "Maximum",
      ]);
    });

    test("references no help text or error that is not shown", () => {
      expect(mount().root.hasAttribute("aria-describedby")).toBe(false);
    });

    test("disables both thumbs when disabled", () => {
      const { start, end } = mount({ disabled: true });
      expect([start, end].every((input) => input.matches(":disabled"))).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      expect(mount().start.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(scripted)("keeps the start at or below the end", async () => {
      const onValueChange = vi.fn();
      const { start, end } = mount({ defaultValue: [40, 42], onValueChange });
      start.focus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{End}");
      expect([start.value, end.value]).toEqual(["42", "42"]);
      end.focus();
      await userEvent.keyboard("{Home}");
      expect([start.value, end.value]).toEqual(["42", "42"]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        [41, 42],
        [42, 42],
      ]);
    });

    test.runIf(scripted)("reports each change and shows the range", async () => {
      const onValueChange = vi.fn();
      const { end, output } = mount({ defaultValue: [20, 80], onValueChange });
      expect(output.textContent).toBe("20–80");
      end.focus();
      await userEvent.keyboard("{ArrowLeft}");
      expect(onValueChange).toHaveBeenLastCalledWith([20, 79], expect.anything());
      expect(output.textContent).toBe("20–79");
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { start, output } = mount({ value: [20, 80], onValueChange });
      start.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(onValueChange).toHaveBeenCalledWith([21, 80], expect.anything());
      expect(start.value).toBe("20");
      expect(output.textContent).toBe("20–80");
    });

    test.runIf(scripted)("formats the shown and spoken values for the locale", () => {
      const { start, end, output } = mount({
        defaultValue: [50, 150],
        min: 0,
        max: 500,
        format: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
        locale: "en-US",
      });
      expect(output.textContent).toBe("$50 – $150");
      expect([start, end].map((input) => input.getAttribute("aria-valuetext"))).toEqual([
        "$50",
        "$150",
      ]);
    });

    test.runIf(scripted)("moves the nearer thumb to a pressed point on the track", async () => {
      const onValueChange = vi.fn();
      const { start, end } = mount({ defaultValue: [20, 80], onValueChange });
      const track = start.parentElement!;
      const { width } = track.getBoundingClientRect();
      await userEvent.click(track, { position: { x: width * 0.9, y: 12 } });
      expect(end.value).not.toBe("80");
      expect(start.value).toBe("20");
      expect(document.activeElement).toBe(end);
      expect(onValueChange).toHaveBeenCalledTimes(1);
    });

    test.runIf(scripted)("submits both values under its name", () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label, name: "price", defaultValue: [10, 90] }, form));
      expect(new FormData(form).getAll("price")).toEqual(["10", "90"]);
    });
  });
}
