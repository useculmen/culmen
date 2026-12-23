import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/time-field";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface TimeFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  hourCycle?: 12 | 24;
  locale?: string;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

const label = "Meeting time";
const description = "In your local time.";
const error = "Enter a time between 9:00 AM and 5:30 PM.";

const contract = uiSdkContract(
  new Set(["data-size", "data-type"]),
  (node) => node.tag === "input" && node.attributes.type === "hidden",
);

export function describeTimeField(render: Render<TimeFieldContract>, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<TimeFieldContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, locale: "en-US", ...props }, host));
    const root = host.firstElementChild as HTMLElement;
    return {
      root,
      group: root.querySelector<HTMLElement>(".culmen-time-field")!,
      segments: [...root.querySelectorAll<HTMLInputElement>(".culmen-time-field__segment")],
    };
  };

  const cases = (base: Partial<TimeFieldContract>) =>
    [{}, ...propCases(spec)].map(
      (props) => [JSON.stringify(props), { ...base, ...props }] as const,
    );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("TimeField in %s mode", (mode) => {
    test.each(cases({ description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("TimeField spec conformance", () => {
    test.each([...cases({}), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        const { locale: _locale, ...markupProps } = { label, ...props };
        disposers.push(renderMarkup(spec)(markupProps, expected));
        expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
      },
    );

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().group);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-field" }).root.classList.contains("app-field")).toBe(true);
    });
  });

  describe("TimeField structure", () => {
    test("is a group named by its label and described by help text, then the error", () => {
      const { group, segments } = mount({ description, error });
      expect(group.getAttribute("role")).toBe("group");
      expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
        label,
      );
      expect(
        group
          .getAttribute("aria-describedby")!
          .split(" ")
          .map((id) => document.getElementById(id)!.textContent),
      ).toEqual([description, error]);
      expect(segments.map((segment) => segment.getAttribute("aria-label"))).toEqual([
        "hour",
        "minute",
        "AM/PM",
      ]);
    });

    test("passes its state to every part", () => {
      const { segments } = mount({ required: true, disabled: true, invalid: true });
      for (const segment of segments) {
        expect(segment.required).toBe(true);
        expect(segment.disabled).toBe(true);
        expect(segment.getAttribute("aria-invalid")).toBe("true");
      }
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      for (const segment of mount({ size: "sm" }).segments) {
        const { width, height } = segment.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("TimeField behavior", () => {
    test("shows a 24-hour value on the locale's clock and submits it unchanged", () => {
      const form = document.createElement("form");
      const { root, segments } = mount({ name: "start", defaultValue: "14:30" });
      form.append(root.closest("main")!);
      document.body.append(form);
      expect(segments.map((segment) => segment.value)).toEqual(["02", "30", "PM"]);
      expect(new FormData(form).get("start")).toBe("14:30");
    });

    test("steps the focused part with the arrow keys and reports the new time", async () => {
      const onValueChange = vi.fn();
      const { segments } = mount({ defaultValue: "14:30", onValueChange });
      segments[0]!.focus();
      await userEvent.keyboard("{ArrowUp}");
      await userEvent.keyboard("{ArrowRight}{ArrowDown}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["15:30", "15:29"]);
    });

    test("shows one hour part and no AM or PM on a 24-hour clock", () => {
      const { segments } = mount({ hourCycle: 24, defaultValue: "14:30" });
      expect(segments.map((segment) => segment.value)).toEqual(["14", "30"]);
    });
  });
}
