import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/date-time-field";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface DateTimeFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  timeZone?: string;
  min?: string;
  max?: string;
  hourCycle?: 12 | 24;
  clearable?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

const label = "Starts";
const description = "Shown in New York time.";
const error = "Choose when it starts.";

const start = "2026-10-14T13:30:00.000Z";

const contract = uiSdkContract(
  new Set(["data-size", "data-type"]),
  (node) => node.tag === "svg" || (node.tag === "input" && node.attributes.type === "hidden"),
);

const day = (name: string) =>
  document.querySelector<HTMLElement>(`[role="gridcell"][aria-label*="${name}"]`)!;

const days = () => [...document.querySelectorAll('[role="gridcell"]')];

const enterDate = async (input: HTMLInputElement, text: string) => {
  await userEvent.fill(input, text);
  await userEvent.tab();
};

const enterTime = async (first: HTMLElement, keys: string) => {
  first.focus();
  await userEvent.keyboard(keys);
};

export function describeDateTimeField(
  render: Render<DateTimeFieldContract>,
  { scripted = true } = {},
) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (
    props: Partial<DateTimeFieldContract> = {},
    host: HTMLElement = document.createElement("main"),
  ) => {
    host.style.cssText = "inline-size: 22rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    const zoned = scripted ? { timeZone: "America/New_York" } : {};
    disposers.push(render({ label, ...zoned, ...props }, host));
    const root = host.querySelector<HTMLElement>(".culmen-field")!;
    const segments = () => [
      ...root.querySelectorAll<HTMLInputElement>(".culmen-time-field__segment"),
    ];
    const named = (name: string) =>
      [...root.querySelectorAll<HTMLButtonElement>("button")].find(
        (button) => (button.getAttribute("aria-label") ?? button.textContent) === name,
      );
    const group = root.querySelector<HTMLElement>(".culmen-date-time-field")!;
    return {
      root,
      group,
      date: root.querySelector<HTMLInputElement>(".culmen-date-picker__input")!,
      trigger: root.querySelector<HTMLButtonElement>(".culmen-date-picker__trigger")!,
      segments,
      button: named,
      errors: () =>
        [...root.querySelectorAll(".culmen-field__error")].map((element) => element.textContent),
      time: () =>
        segments()
          .map((segment) => segment.value)
          .join(" "),
      said: () =>
        (group.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" "),
    };
  };

  const mountForm = (props: Partial<DateTimeFieldContract>) => {
    const form = document.createElement("form");
    form.addEventListener("submit", (event) => event.preventDefault());
    return { form, ...mount({ name: "start", ...props }, form) };
  };

  const cases = (base: Partial<DateTimeFieldContract>) =>
    [{}, ...propCases(spec)].map(
      (props) => [JSON.stringify(props), { ...base, ...props }] as const,
    );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("DateTimeField in %s mode", (mode) => {
    test.each(cases({ description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("DateTimeField spec conformance", () => {
    test.each([...cases({}), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ label, ...props }, expected));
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

  describe("DateTimeField structure", () => {
    test("is a group named by its label and described by help text, then the error", () => {
      const { group, said } = mount({ description, error });
      expect(group.getAttribute("role")).toBe("group");
      expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
        label,
      );
      expect(said()).toBe(`${description} ${error}`);
    });

    test("references no help text or error that is not shown", () => {
      expect(mount().group.hasAttribute("aria-describedby")).toBe(false);
    });

    test("passes its state to the date and every part of the time", () => {
      const { date, segments } = mount({ required: true, disabled: true, invalid: true });
      for (const input of [date, ...segments()]) {
        expect(input.required).toBe(true);
        expect(input.disabled).toBe(true);
        expect(input.getAttribute("aria-invalid")).toBe("true");
      }
    });

    test("marks a required field once, at its own label", () => {
      const { root } = mount({ required: true });
      const marks = [...root.querySelectorAll(".culmen-field__label")].map(
        (element) => getComputedStyle(element, "::after").content,
      );
      expect(marks[0]).toContain("*");
      expect(marks.slice(1)).toEqual(["none", "none"]);
    });

    test("stays inside a phone screen", () => {
      const { root, group } = mount();
      root.parentElement!.style.inlineSize = "15rem";
      const { right } = group.getBoundingClientRect();
      for (const control of group.querySelectorAll(".culmen-date-picker, .culmen-time-field"))
        expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
    });
  });

  describe.runIf(scripted)("DateTimeField value", () => {
    test("gives the group the app's attributes and runs the app's key handler beside its own", async () => {
      const onKeyDown = vi.fn();
      const onValueChange = vi.fn();
      const given = { title: "Start of the meeting", onKeyDown, onValueChange };
      const { group, date } = mount({ ...given, defaultValue: start } as object);
      expect(group.title).toBe("Start of the meeting");
      await userEvent.fill(date, "10/20/2026");
      await userEvent.keyboard("{Enter}");
      expect(onKeyDown).toHaveBeenCalledOnce();
      expect(date.value).toBe("10/20/2026");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-20T13:30:00.000Z", expect.anything());
    });

    test("shows an instant in its time zone and reports a change as an instant", async () => {
      const onValueChange = vi.fn();
      const { date, time, segments } = mount({
        timeZone: "Asia/Kolkata",
        defaultValue: "2026-10-14T20:00:00.000Z",
        onValueChange,
      });
      expect(date.value).toBe("10/15/2026");
      expect(time()).toBe("01 30 AM");
      await enterTime(segments()[0]!, "{ArrowUp}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        "2026-10-14T21:00:00.000Z",
      ]);
      expect(time()).toBe("02 30 AM");
    });

    test("has no value until both parts are filled, and asks for the time on leaving", async () => {
      const onValueChange = vi.fn();
      const { date, segments, said, group } = mount({ onValueChange });
      const other = document.body.appendChild(document.createElement("button"));
      await enterDate(date, "10/14/2026");
      expect(said()).toBe("");
      other.focus();
      await expect.poll(said).toBe("Enter a time too.");
      expect(segments()[0]!.getAttribute("aria-invalid")).toBe("true");
      expect(date.hasAttribute("aria-invalid")).toBe(false);
      expect(onValueChange).not.toHaveBeenCalled();
      await enterTime(segments()[0]!, "0930a");
      await expect
        .poll(() => onValueChange.mock.calls.map(([value]) => value))
        .toEqual(["2026-10-14T13:30:00.000Z"]);
      other.focus();
      await expect.poll(() => group.hasAttribute("aria-describedby")).toBe(false);
    });

    test("asks for the date when only the time is filled", async () => {
      const onValueChange = vi.fn();
      const { date, segments, said } = mount({ onValueChange });
      const other = document.body.appendChild(document.createElement("button"));
      await enterTime(segments()[0]!, "0930a");
      other.focus();
      await expect.poll(said).toBe("Enter a date too.");
      expect(date.getAttribute("aria-invalid")).toBe("true");
      expect(onValueChange).not.toHaveBeenCalled();
      await enterDate(date, "10/14/2026");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-14T13:30:00.000Z", expect.anything());
    });

    test("does not ask for the time while a day is being picked", async () => {
      const { trigger, date, said } = mount();
      await userEvent.click(trigger);
      await userEvent.click(day("October 22"));
      await expect.poll(() => date.value).toBe("10/22/2026");
      expect(document.activeElement).toBe(trigger);
      expect(said()).toBe("");
    });

    test("has no value once a part is emptied", async () => {
      const onValueChange = vi.fn();
      const { date, segments, time } = mount({
        defaultValue: "2026-10-14T13:30:00.000Z",
        onValueChange,
      });
      await enterTime(segments()[1]!, "{Backspace}");
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      expect(date.value).toBe("10/14/2026");
      expect(time()).toBe("09  AM");
    });

    test("keeps a time that the clocks skip and gives it no value", async () => {
      const onValueChange = vi.fn();
      const { form, date, segments, time, said } = mountForm({ onValueChange });
      await enterDate(date, "03/08/2026");
      await enterTime(segments()[0]!, "0230a");
      await expect.poll(said).toContain("skip this time");
      expect(time()).toBe("02 30 AM");
      expect(onValueChange).not.toHaveBeenCalled();
      expect(form.checkValidity()).toBe(false);
      await enterTime(segments()[0]!, "{ArrowUp}");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-03-08T07:30:00.000Z", expect.anything());
      await expect.poll(() => form.checkValidity()).toBe(true);
      expect(said()).toBe("");
    });

    test("offers the second of two equal times and stays with it", async () => {
      const onValueChange = vi.fn();
      const { segments, said, button } = mount({
        defaultValue: "2026-11-01T05:30:00.000Z",
        onValueChange,
      });
      expect(said()).toContain("This is the first one.");
      await userEvent.click(button("Use the second")!);
      await expect.poll(said).toContain("This is the second one.");
      await enterTime(segments()[1]!, "{ArrowUp}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        "2026-11-01T06:30:00.000Z",
        "2026-11-01T06:31:00.000Z",
      ]);
      await userEvent.click(button("Use the first")!);
      expect(onValueChange).toHaveBeenLastCalledWith("2026-11-01T05:31:00.000Z", expect.anything());
    });

    test("holds limits that cross midnight on both days", async () => {
      const onValueChange = vi.fn();
      const { date, segments, said } = mount({
        min: "2026-10-15T02:00:00.000Z",
        max: "2026-10-15T06:00:00.000Z",
        onValueChange,
      });
      await enterDate(date, "10/14/2026");
      await enterTime(segments()[0]!, "0930p");
      await expect.poll(said).toMatch(/^Choose Oct 14, 2026, 10:00\sPM or later\.$/);
      expect(onValueChange).not.toHaveBeenCalled();
      await enterTime(segments()[0]!, "1100p");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-15T03:00:00.000Z", expect.anything());
      await enterDate(date, "10/15/2026");
      await expect.poll(said).toMatch(/^Choose Oct 15, 2026, 2:00\sAM or earlier\.$/);
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      await enterTime(segments()[0]!, "0130a");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-15T05:30:00.000Z", expect.anything());
    });

    test("a day outside the limits gives one message that names the limit", async () => {
      const { date, segments, errors } = mount({ min: start });
      const other = document.body.appendChild(document.createElement("button"));
      const limit = expect.stringMatching(/^Choose Oct 14, 2026, 9:30\sAM or later\.$/);
      await enterDate(date, "10/10/2026");
      await expect.poll(errors).toEqual([limit]);
      other.focus();
      await expect.poll(errors).toEqual([limit]);
      expect(date.getAttribute("aria-invalid")).toBe("true");
      expect(segments()[0]!.hasAttribute("aria-invalid")).toBe(false);
      await enterTime(segments()[0]!, "0930a");
      expect(errors()).toEqual([limit]);
    });

    test.each(["a press", "Alt and the down arrow"])(
      "the calendar keeps its limits after a day outside them was typed, opened with %s",
      async (way) => {
        const { date, trigger, errors } = mount({ defaultValue: start, min: start });
        await userEvent.fill(date, "08/10/2026");
        if (way === "a press") await userEvent.click(trigger);
        else await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("true");
        await expect
          .poll(errors)
          .toEqual([expect.stringMatching(/^Choose Oct 14, 2026, 9:30\sAM or later\.$/)]);
        expect(days().length).toBeGreaterThan(0);
        if (way === "a press") {
          expect(day("October 13").getAttribute("aria-disabled")).toBe("true");
          await userEvent.click(day("October 22"));
          await expect.poll(() => date.value).toBe("10/22/2026");
          expect(errors()).toEqual([]);
        } else
          expect(
            days().filter((element) => element.getAttribute("aria-disabled") !== "true"),
          ).toEqual([]);
      },
    );

    test("picking the day that is already set replaces text that cannot be read", async () => {
      const onValueChange = vi.fn();
      const { date, trigger, errors } = mount({ defaultValue: start, onValueChange });
      await enterDate(date, "junk");
      for (const [name, text] of [
        ["October 14", "10/14/2026"],
        ["October 15", "10/15/2026"],
        ["October 14", "10/14/2026"],
      ] as const) {
        await userEvent.click(trigger);
        await userEvent.click(day(name));
        await expect.poll(() => date.value).toBe(text);
        await expect.poll(errors).toEqual([]);
      }
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        null,
        start,
        "2026-10-15T13:30:00.000Z",
        start,
      ]);
    });

    test("Clear also empties a date that cannot be read", async () => {
      const { date, errors, button } = mount({ clearable: true });
      await enterDate(date, "junk");
      await expect.poll(() => button("Clear")).toBeDefined();
      await userEvent.click(button("Clear")!);
      await expect.poll(() => date.value).toBe("");
      await expect.poll(errors).toEqual([]);
      expect(document.activeElement).toBe(date);
    });

    test("stays as given while the app holds the value", async () => {
      const onValueChange = vi.fn();
      const { segments, time } = mount({ value: "2026-10-14T13:30:00.000Z", onValueChange });
      await enterTime(segments()[0]!, "{ArrowUp}");
      expect(onValueChange).toHaveBeenCalledWith("2026-10-14T14:30:00.000Z", expect.anything());
      await expect.poll(time).toBe("09 30 AM");
    });

    test("keeps a half filled field while the app holds no value", async () => {
      const { date, segments, time, said } = mount({ value: null });
      const other = document.body.appendChild(document.createElement("button"));
      await enterDate(date, "10/14/2026");
      await enterTime(segments()[0]!, "09");
      other.focus();
      await expect.poll(said).toBe("Enter a time too.");
      expect(date.value).toBe("10/14/2026");
      expect(time()).toBe("09  ");
    });

    test("clears both parts, also a time that is half filled, and focuses the date", async () => {
      const onValueChange = vi.fn();
      const { date, segments, time, button } = mount({
        clearable: true,
        defaultValue: "2026-10-14T13:30:00.000Z",
        onValueChange,
      });
      await enterTime(segments()[1]!, "{Backspace}");
      await userEvent.click(button("Clear")!);
      await expect.poll(() => date.value).toBe("");
      expect(time()).toBe("  ");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([null]);
      expect(document.activeElement).toBe(date);
      expect(button("Clear")).toBeUndefined();
    });
  });

  describe.runIf(scripted)("DateTimeField in a form", () => {
    test("submits one instant under its name, and an empty text without one", async () => {
      const { form, date, segments } = mountForm({ required: true });
      expect([...new FormData(form)]).toEqual([["start", ""]]);
      expect(form.checkValidity()).toBe(false);
      await enterDate(date, "10/14/2026");
      expect(form.checkValidity()).toBe(false);
      await enterTime(segments()[0]!, "0930a");
      await expect
        .poll(() => [...new FormData(form)])
        .toEqual([["start", "2026-10-14T13:30:00.000Z"]]);
      expect(form.checkValidity()).toBe(true);
    });

    test.each([
      ["a day before the limit", "10/10/2026", /^Choose Oct 13, 2026, 9:30\sAM or later\.$/],
      ["a day after the limit", "10/25/2026", /^Choose Oct 20, 2026, 9:30\sAM or earlier\.$/],
      ["a date that cannot be read", "junk", /^Enter a valid date\.$/],
    ])("%s, typed over a value, takes the value away", async (_, text, message) => {
      const onValueChange = vi.fn();
      const { form, date, time, errors } = mountForm({
        defaultValue: start,
        min: "2026-10-13T13:30:00.000Z",
        max: "2026-10-20T13:30:00.000Z",
        onValueChange,
      });
      await enterDate(date, text);
      await expect.poll(errors).toEqual([expect.stringMatching(message)]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([null]);
      expect(new FormData(form).get("start")).toBe("");
      expect(form.checkValidity()).toBe(false);
      expect(date.value).toBe(text);
      expect(date.getAttribute("aria-invalid")).toBe("true");
      expect(time()).toBe("09 30 AM");
      await enterDate(date, "10/14/2026");
      await expect.poll(errors).toEqual([]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([null, start]);
      expect(date.value).toBe("10/14/2026");
      expect(new FormData(form).get("start")).toBe(start);
      expect(form.checkValidity()).toBe(true);
    });

    test("Enter also takes away the value of a date that is refused", async () => {
      const { form, date } = mountForm({ defaultValue: start, min: start });
      for (const text of ["10/10/2026", "junk"]) {
        await userEvent.fill(date, text);
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => new FormData(form).get("start")).toBe("");
        expect(date.value).toBe(text);
        await userEvent.fill(date, "10/14/2026");
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => new FormData(form).get("start")).toBe(start);
      }
    });

    test("an optional field that is half filled blocks the form", async () => {
      const { form, date } = mountForm({});
      expect(form.checkValidity()).toBe(true);
      await enterDate(date, "10/14/2026");
      await expect.poll(() => form.checkValidity()).toBe(false);
    });

    test("a disabled field submits nothing", () => {
      const { form } = mountForm({ disabled: true, defaultValue: "2026-10-14T13:30:00.000Z" });
      expect([...new FormData(form)]).toEqual([]);
    });

    test("a form reset goes back to the first value and reports it once", async () => {
      const onValueChange = vi.fn();
      const { form, date, segments, time } = mountForm({
        defaultValue: "2026-10-14T13:30:00.000Z",
        onValueChange,
      });
      await enterDate(date, "11/03/2026");
      await enterTime(segments()[1]!, "{Backspace}");
      form.reset();
      await expect.poll(() => date.value).toBe("10/14/2026");
      await expect.poll(time).toBe("09 30 AM");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        "2026-11-03T14:30:00.000Z",
        null,
        "2026-10-14T13:30:00.000Z",
      ]);
      expect(new FormData(form).get("start")).toBe("2026-10-14T13:30:00.000Z");
    });

    test("a form reset takes away a date that was refused", async () => {
      const onValueChange = vi.fn();
      const { form, date, errors } = mountForm({ defaultValue: start, min: start, onValueChange });
      for (const text of ["junk", "10/10/2026"]) {
        onValueChange.mockClear();
        await enterDate(date, text);
        form.reset();
        await expect.poll(() => date.value).toBe("10/14/2026");
        await expect.poll(errors).toEqual([]);
        expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([null, start]);
        expect(new FormData(form).get("start")).toBe(start);
      }
    });

    test("a form reset empties a field that is half filled", async () => {
      const { form, date, segments, time } = mountForm({});
      await enterDate(date, "10/14/2026");
      await enterTime(segments()[0]!, "09");
      form.reset();
      await expect.poll(() => date.value).toBe("");
      await expect.poll(time).toBe("  ");
      expect(form.checkValidity()).toBe(true);
    });
  });
}
