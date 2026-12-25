import spec from "@culmen/core/specs/repeat-field";
import { sharedAnnouncer, type SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

type Details = { reason: string; cancel: () => void };

export interface RepeatFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: Details) => void;
  start?: string;
  timeZone?: string;
  locale?: string;
  weekStartsOn?: 0 | 1;
}

const contract = uiSdkContract(
  new Set(["data-size"]),
  (node) => node.tag === "option" || node.attributes.type === "hidden",
);

const named = (label: string) =>
  [...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")].find(
    (control) => control.labels?.[0]?.textContent === label,
  )!;

const options = (label: string) =>
  [...(named(label) as HTMLSelectElement).options]
    .filter(({ hidden }) => !hidden)
    .map(({ text }) => text);

const shown = (label: string) => (named(label) as HTMLSelectElement).selectedOptions[0]?.text;

const day = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>(".culmen-toggle")].find(
    ({ lastElementChild }) => lastElementChild?.textContent === name,
  )!;

const summary = () => document.querySelector("output")!.textContent;

const type = async (label: string, text: string) => {
  await userEvent.fill(named(label), text);
  await userEvent.keyboard("{Enter}");
};

const steps = (onValueChange: ReturnType<typeof vi.fn>) =>
  onValueChange.mock.calls.map(([value]) => value);

const tuesday = "2027-03-09T10:00";

export function describeRepeatField(render: Render<RepeatFieldContract>, { scripted = true } = {}) {
  describeField(render, spec, contract, { grouped: true });

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<RepeatFieldContract> = {}, tag = "main") => {
    const host = document.createElement(tag);
    host.style.cssText =
      "display: block; inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    host.addEventListener("submit", (event) => event.preventDefault());
    document.body.append(host);
    disposers.push(
      render(
        { label: "Repeats", locale: "en-US", timeZone: "Europe/Berlin", start: tuesday, ...props },
        host,
      ),
    );
    return host;
  };

  afterEach(() => {
    vi.restoreAllMocks();
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("RepeatField", () => {
    test("is a group with the name of the field", () => {
      const group = mount().querySelector('[role="group"]')!;
      expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Repeats",
      );
    });
  });

  describe.runIf(scripted)("RepeatField rules", () => {
    test.each(["light", "dark"])("passes axe with a rule in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      mount({ defaultValue: "FREQ=WEEKLY;UNTIL=20270630T215959Z" });
      await expectNoAxeViolations();
    });

    test("builds every second Tuesday until June and reads it back", async () => {
      const onValueChange = vi.fn();
      mount({ onValueChange });
      expect(summary()).toBe("");
      await userEvent.selectOptions(named("Repeats"), "Weekly");
      expect(summary()).toBe("Every week on Tuesday");
      expect(day("Tuesday").getAttribute("aria-pressed")).toBe("true");
      await type("Every", "2");
      expect((named("Every") as HTMLInputElement).value).toBe("2 weeks");
      await userEvent.selectOptions(named("Ends"), "On a date");
      await type("Last day", "06/30/2027");
      expect(summary()).toBe("Every 2 weeks on Tuesday, until June 30, 2027");
      expect(steps(onValueChange)).toEqual([
        "FREQ=WEEKLY",
        "FREQ=WEEKLY;INTERVAL=2",
        "FREQ=WEEKLY;INTERVAL=2;UNTIL=20270713T215959Z",
        "FREQ=WEEKLY;INTERVAL=2;UNTIL=20270630T215959Z",
      ]);
    });

    test("builds it with the keyboard alone", async () => {
      const onValueChange = vi.fn();
      mount({ onValueChange });
      await userEvent.tab();
      expect(document.activeElement).toBe(named("Repeats"));
      await userEvent.keyboard("w");
      await userEvent.tab();
      await userEvent.keyboard("{ArrowUp}");
      await userEvent.tab();
      expect(document.activeElement).toBe(day("Tuesday"));
      await userEvent.keyboard("{ArrowRight}{ArrowRight} ");
      await userEvent.tab();
      expect(document.activeElement).toBe(named("Ends"));
      await userEvent.keyboard("a");
      expect(summary()).toBe("Every 2 weeks on Tuesday and Thursday, 10 times");
      expect(onValueChange.mock.lastCall![0]).toBe("FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=10");
    });

    test("says the rule in words after a change", async () => {
      const say = vi.spyOn(sharedAnnouncer(), "say");
      mount();
      await userEvent.selectOptions(named("Repeats"), "Monthly");
      await expect
        .poll(() => say.mock.calls.map(([words]) => words.trim()))
        .toEqual(["Every month on day 9"]);
    });

    test("keeps one weekday pressed", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: "FREQ=WEEKLY", onValueChange });
      await userEvent.click(day("Tuesday"));
      expect(day("Tuesday").getAttribute("aria-pressed")).toBe("true");
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.click(day("Friday"));
      await userEvent.click(day("Tuesday"));
      expect(steps(onValueChange)).toEqual(["FREQ=WEEKLY;BYDAY=TU,FR", "FREQ=WEEKLY;BYDAY=FR"]);
      expect(summary()).toBe("Every week on Friday");
    });

    test("puts the first day of the week first, and writes it where it counts", async () => {
      const onValueChange = vi.fn();
      const host = mount({ defaultValue: "FREQ=WEEKLY", weekStartsOn: 0, onValueChange });
      expect(host.querySelector(".culmen-toggle")!.textContent).toBe("SunSunday");
      await type("Every", "2");
      expect(onValueChange.mock.lastCall![0]).toBe("FREQ=WEEKLY;INTERVAL=2;WKST=SU");
    });

    test("offers the places of the start in a month and a year", async () => {
      const onValueChange = vi.fn();
      mount({ start: "2027-06-29", onValueChange });
      await userEvent.selectOptions(named("Repeats"), "Monthly");
      expect(options("On")).toEqual(["Day 29", "The last Tuesday"]);
      await userEvent.selectOptions(named("On"), "The last Tuesday");
      expect(summary()).toBe("Every month on the last Tuesday");
      await userEvent.selectOptions(named("Repeats"), "Yearly");
      expect(options("On")).toEqual(["June 29", "The last Tuesday of June"]);
      expect(summary()).toBe("Every year on June 29");
      expect(steps(onValueChange)).toEqual([
        "FREQ=MONTHLY",
        "FREQ=MONTHLY;BYDAY=-1TU",
        "FREQ=YEARLY",
      ]);
    });

    test("an emptied number goes back, and one that is too large stops at the most", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: "FREQ=DAILY;INTERVAL=3", onValueChange });
      const every = named("Every") as HTMLInputElement;
      await userEvent.clear(every);
      await userEvent.tab();
      expect(every.value).toBe("3 days");
      expect(onValueChange).not.toHaveBeenCalled();
      await type("Every", "500");
      expect(every.value).toBe("99 days");
      expect(summary()).toBe("Every 99 days");
    });

    test("an emptied end date goes back", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: "FREQ=DAILY;UNTIL=20270630T215959Z", onValueChange });
      await type("Last day", "");
      await userEvent.tab();
      expect((named("Last day") as HTMLInputElement).value).toBe("06/30/2027");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("a rule it cannot read stays until the person picks another", async () => {
      const onValueChange = vi.fn();
      const value = "FREQ=MONTHLY;BYDAY=-2MO";
      const host = mount({ defaultValue: value, name: "repeat", onValueChange }, "form");
      const sent = () => new FormData(host as HTMLFormElement).get("repeat");
      expect(shown("Repeats")).toBe("Custom");
      expect(summary()).toContain("stays as it is");
      expect(sent()).toBe(value);
      expect(named("Every")).toBeUndefined();
      await userEvent.selectOptions(named("Repeats"), "Daily");
      expect(sent()).toBe("FREQ=DAILY");
      expect(options("Repeats")).not.toContain("Custom");
      expect(steps(onValueChange)).toEqual(["FREQ=DAILY"]);
    });

    test("nothing is written when only looked at, and larger numbers of a rule stay", async () => {
      const onValueChange = vi.fn();
      mount({ defaultValue: "FREQ=WEEKLY;WKST=MO;BYDAY=TU;INTERVAL=120", onValueChange });
      expect((named("Every") as HTMLInputElement).value).toBe("120 weeks");
      for (let stop = 0; stop < 6; stop += 1) await userEvent.tab();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("a refused change leaves every control as it was", async () => {
      const onValueChange = vi.fn((_: string | null, details: Details) => details.cancel());
      mount({ defaultValue: "FREQ=WEEKLY", onValueChange });
      await userEvent.selectOptions(named("Repeats"), "Daily");
      await userEvent.click(day("Friday"));
      await type("Every", "4");
      await userEvent.selectOptions(named("Ends"), "On a date");
      expect(new Set(steps(onValueChange)).size).toBe(4);
      expect(shown("Repeats")).toBe("Weekly");
      expect(day("Friday").getAttribute("aria-pressed")).toBe("false");
      await expect.poll(() => (named("Every") as HTMLInputElement).value).toBe("1 week");
      expect(shown("Ends")).toBe("Never");
      expect(summary()).toBe("Every week on Tuesday");
    });

    test("a value of the app wins over the choice of the person", async () => {
      const onValueChange = vi.fn();
      mount({ value: "FREQ=WEEKLY", onValueChange });
      await userEvent.selectOptions(named("Repeats"), "Does not repeat");
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      expect(shown("Repeats")).toBe("Weekly");
      expect(summary()).toBe("Every week on Tuesday");
    });

    test("a required field starts without a choice and offers no way back to none", async () => {
      const form = mount({ required: true }, "form") as HTMLFormElement;
      expect(options("Repeats")).toEqual(["Daily", "Weekly", "Monthly", "Yearly"]);
      expect(form.checkValidity()).toBe(false);
      named("Repeats").focus();
      await userEvent.keyboard("d");
      expect(form.checkValidity()).toBe(true);
    });

    test("a form submits the rule and a reset brings the first one back", async () => {
      const form = mount(
        { name: "repeat", defaultValue: "FREQ=DAILY", start: "2027-03-09" },
        "form",
      ) as HTMLFormElement;
      const sent = () => new FormData(form).get("repeat");
      await userEvent.selectOptions(named("Ends"), "On a date");
      expect(sent()).toBe("FREQ=DAILY;UNTIL=20270318");
      form.reset();
      await expect.poll(sent).toBe("FREQ=DAILY");
      await expect.poll(() => shown("Repeats")).toBe("Daily");
      expect(shown("Ends")).toBe("Never");
    });

    test("without a start it writes out the day it begins with", async () => {
      const onValueChange = vi.fn();
      const host = document.createElement("main");
      document.body.append(host);
      disposers.push(render({ label: "Repeats", locale: "en-US", onValueChange }, host));
      await userEvent.selectOptions(named("Repeats"), "Weekly");
      expect(onValueChange.mock.lastCall![0]).toMatch(/^FREQ=WEEKLY;BYDAY=[A-Z]{2}$/);
      await userEvent.selectOptions(named("Repeats"), "Yearly");
      expect(onValueChange.mock.lastCall![0]).toMatch(/^FREQ=YEARLY;BYMONTH=\d+;BYMONTHDAY=\d+$/);
    });

    test("fits a phone, and its buttons are large enough to press", () => {
      const host = mount({ defaultValue: "FREQ=WEEKLY;COUNT=10", size: "sm" });
      host.style.inlineSize = "18rem";
      expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
      for (const button of host.querySelectorAll(".culmen-toggle")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
        expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
      }
    });
  });
}
