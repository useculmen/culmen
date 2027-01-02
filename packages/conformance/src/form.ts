import { sharedAnnouncer } from "@culmen/core";
import {
  defineFields,
  type Field,
  type FormSessionOptions,
  type SaveContext,
  type SaveResult,
} from "@culmen/core/engines/form";
import spec from "@culmen/core/specs/form";
import axe from "axe-core";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { commandEnter } from "./command-enter.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { openForm } from "./samples/shared-form.ts";
import { describeStatic } from "./static.ts";

export const formFixture = defineFields([
  {
    name: "name",
    label: "Name",
    type: "text",
    required: true,
    description: "Shows on the invoice.",
    autocomplete: "name",
  },
  { name: "news", label: "Send me news", type: "boolean" },
]);

export const formKinds = defineFields([
  { name: "title", label: "Title", type: "text", required: true, min: 3 },
  { name: "notes", label: "Notes", type: "text", multiline: true, placeholder: "Optional" },
  { name: "email", label: "Email", type: "email", autocomplete: "email" },
  { name: "site", label: "Site", type: "url" },
  { name: "secret", label: "Secret", type: "password" },
  { name: "seats", label: "Seats", type: "integer", min: 1, max: 20 },
  { name: "price", label: "Price", type: "number" },
  { name: "due", label: "Due", type: "date" },
  { name: "call", label: "Call", type: "date-time" },
  { name: "leave", label: "Leave", type: "date-range", description: "Both days count." },
  { name: "news", label: "News", type: "boolean", description: "Once a month." },
  { name: "alerts", label: "Alerts", type: "boolean", control: "switch", description: "At once." },
  { name: "size", label: "Size", type: "choice", options: ["Small", "Large"], required: true },
  {
    name: "team",
    label: "Team",
    type: "choice",
    options: ["Design", "Sales"],
    control: "select",
    autocomplete: "organization",
  },
  { name: "days", label: "Days", type: "choices", options: ["Monday", "Tuesday"] },
  {
    name: "stops",
    label: "Stops",
    type: "list",
    rowLabel: "Stop",
    addLabel: "Add stop",
    fields: [{ name: "city", label: "City", type: "text", required: true }],
  },
]);

export const formSteps = [
  { label: "You", title: "About you", fields: ["name"] },
  { label: "Trip", title: "Your trip", fields: ["city"] },
  { label: "Review", title: "Check your answers", review: true },
];

export const formStepFields = defineFields([
  { name: "name", label: "Name", type: "text", required: true },
  { name: "city", label: "City", type: "text", required: true },
]);

type Save = (
  values: Readonly<Record<string, unknown>>,
  context: SaveContext,
) => void | SaveResult | Promise<void | SaveResult>;

export interface FormContract extends Omit<
  FormSessionOptions,
  "fields" | "onSave" | "locale" | "t" | "disabled"
> {
  disabled?: boolean;
  class?: string;
  fields?: readonly Field[];
  onSave?: Save;
  title?: string;
  description?: string;
  submitLabel?: string;
  summary?: boolean;
}

export type Render = (props: FormContract, container: HTMLElement) => () => void;

const later = () => {
  const { promise, resolve, reject } = Promise.withResolvers<SaveResult | void>();
  return { promise, resolve, reject };
};

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);

const speech = { timeout: 5000 };

const leavesFreely = () => dispatchEvent(new Event("beforeunload", { cancelable: true }));

const pressWhile = (button: HTMLElement, move: () => void) => {
  const { x, y } = button.getBoundingClientRect();
  const at = { bubbles: true, pointerId: 1, button: 0, clientX: x + 5, clientY: y + 5 };
  button.dispatchEvent(new PointerEvent("pointerdown", at));
  move();
  document.body.dispatchEvent(new PointerEvent("pointerup", at));
};

const skipSameValues = () => {
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
  Object.defineProperty(HTMLInputElement.prototype, "value", {
    ...native,
    set(this: HTMLInputElement, next: string) {
      const isDate = this.type === "date" || this.type === "datetime-local";
      if (!isDate || native.get!.call(this) !== next) native.set!.call(this, next);
    },
  });
  onTestFinished(() => {
    Object.defineProperty(HTMLInputElement.prototype, "value", native);
  });
};

const hideFocus = () => {
  const matches = Element.prototype.matches;
  const hidden = [
    vi.spyOn(document, "activeElement", "get").mockReturnValue(document.body),
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (
      this: Element,
      selector: string,
    ) {
      return !selector.includes(":focus") && matches.call(this, selector);
    }),
  ];
  const show = () => {
    for (const spy of hidden) spy.mockRestore();
  };
  onTestFinished(show);
  return show;
};

const setDay = (input: HTMLInputElement, day: string) => {
  input.value = day;
  input.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true }));
};

export function describeForm(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, FormContract>(spec, render, {});

  if (!scripted) return;

  const open = (props: FormContract = {}, host?: HTMLElement) => {
    const root = mount(props, host) as HTMLFormElement;
    const named = <E extends HTMLElement = HTMLInputElement>(name: string) =>
      root.querySelector<E>(`[name="${name}"]`)!;
    const part = (name: string) => root.querySelector<HTMLElement>(`.culmen-form__${name}`);
    const press = (name: string) =>
      userEvent.click(page.elementLocator(root).getByRole("button", { name, exact: true }));
    const errorOf = (name: string) =>
      (named(name).getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id))
        .find((element) => element?.className.endsWith("__error"))?.textContent;
    return {
      root,
      named,
      part,
      press,
      errorOf,
      save: () => press("Save"),
      status: () => part("status")!.textContent,
      alert: () => root.querySelector(".culmen-alert")?.textContent,
    };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  });

  describe("Form fields", () => {
    test("draws a native control with the real name for every type of field", () => {
      const { root } = open({ fields: formKinds, defaultValues: { stops: [{ city: "Pune" }] } });
      const controls = [...root.querySelectorAll<HTMLInputElement>("input, select, textarea")].map(
        ({ name, type }) => `${name}: ${type}`,
      );
      expect(controls).toEqual([
        "title: text",
        "notes: textarea",
        "email: email",
        "site: url",
        "secret: password",
        "seats: number",
        "price: number",
        "due: date",
        "call: datetime-local",
        "leave.start: date",
        "leave.end: date",
        "news: checkbox",
        "alerts: checkbox",
        "size: radio",
        "size: radio",
        "team: select-one",
        "days: checkbox",
        "days: checkbox",
        "stops.0.city: text",
      ]);
    });

    test("gives the browser the limits and the hints of a field", () => {
      const { named } = open({ fields: formKinds });
      expect(named("title")).toMatchObject({ required: true, minLength: 3 });
      expect(named("seats")).toMatchObject({ min: "1", max: "20", step: "1" });
      expect(named("price").step).toBe("any");
      expect(named("email").getAttribute("autocomplete")).toBe("email");
      expect(named("team").getAttribute("autocomplete")).toBe("organization");
      expect(named("notes").placeholder).toBe("Optional");
      expect(named("notes").dataset).toHaveProperty("grow");
    });

    test("draws and reviews a field that has the name of a part of every object", async () => {
      const { named, press } = open({
        fields: [{ name: "constructor", label: "Constructor", type: "text" }],
        steps: [
          { label: "Build", fields: ["constructor"] },
          { label: "Review", review: true },
        ],
        defaultStep: 1,
      });
      expect(document.querySelector("dd")!.textContent).toBe("No answer");
      await press("Change Build");
      await expect.poll(() => named("constructor")?.type).toBe("text");
    });

    test("shows the start values and saves what the person changed", async () => {
      const onSave = vi.fn<Save>();
      const { named, save } = open({
        fields: formKinds,
        defaultValues: { title: "Offsite", size: "Small", leave: ["2026-10-14", "2026-10-16"] },
        onSave,
      });
      expect(named("title").value).toBe("Offsite");
      expect(named("leave.end").value).toBe("2026-10-16");
      await userEvent.fill(named("seats"), "4");
      await userEvent.fill(named("due"), "2026-10-20");
      await userEvent.fill(named("leave.end"), "2026-10-18");
      await userEvent.click(page.getByRole("switch", { name: "Alerts" }));
      await userEvent.click(page.getByLabelText("Large"));
      await userEvent.selectOptions(named("team"), "Sales");
      await userEvent.click(page.getByLabelText("Tuesday"));
      await userEvent.click(page.getByLabelText("Monday"));
      await userEvent.click(page.getByRole("button", { name: "Add stop" }));
      await expect.poll(() => named("stops.0.city")).toBe(document.activeElement);
      await userEvent.keyboard("Pune");
      await save();
      await expect.poll(() => onSave.mock.calls.length).toBe(1);
      expect(onSave.mock.calls[0]).toEqual([
        {
          title: "Offsite",
          seats: 4,
          due: "2026-10-20",
          leave: ["2026-10-14", "2026-10-18"],
          news: false,
          alerts: true,
          size: "Large",
          team: "Sales",
          days: ["Monday", "Tuesday"],
          stops: [{ city: "Pune" }],
        },
        {
          changed: ["seats", "due", "leave", "alerts", "size", "team", "days", "stops"],
          signal: expect.any(AbortSignal),
        },
      ]);
    });

    test("takes back the answer to an optional choice", async () => {
      const onSave = vi.fn<Save>();
      const { root, save } = open({
        fields: [{ name: "size", label: "Size", type: "choice", options: ["Small", "Large"] }],
        defaultValues: { size: "Small" },
        onSave,
      });
      await userEvent.click(page.elementLocator(root).getByLabelText("No answer"));
      await save();
      await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({});
    });

    test("never erases a number that the browser cannot read", async () => {
      const onSave = vi.fn<Save>();
      const { named, save, errorOf } = open({
        fields: [{ name: "seats", label: "Seats", type: "number" }],
        onSave,
      });
      await userEvent.click(named("seats"));
      await userEvent.keyboard("1e");
      await save();
      await expect.poll(() => errorOf("seats")).toBe("Enter a number");
      expect(named("seats").validity.badInput).toBe(true);
      expect(onSave).not.toHaveBeenCalled();
      await userEvent.click(named("seats"));
      await userEvent.keyboard("{End}2");
      await expect.poll(() => errorOf("seats")).toBeUndefined();
      expect(named("seats").value).toBe("1e2");
    });

    test("puts back the text that the app refuses", async () => {
      const { named } = open({
        defaultValues: { name: "Ada" },
        onValuesChange: (_, details) => details.cancel(),
      });
      await userEvent.click(named("name"));
      await userEvent.keyboard("{End}!");
      await expect.poll(() => named("name").value).toBe("Ada");
      await userEvent.click(named("news"));
      await expect.poll(() => named("news").checked).toBe(false);
    });

    test("a reset goes back to the start values", async () => {
      const { root, named } = open({
        fields: formKinds,
        defaultValues: { title: "Offsite", size: "Small", news: true },
      });
      await userEvent.fill(named("title"), "Other");
      await userEvent.click(named("news"));
      await userEvent.click(page.getByLabelText("Large"));
      root.reset();
      await expect.poll(() => named("title").value).toBe("Offsite");
      expect(named("news").checked).toBe(true);
      expect(new FormData(root).get("size")).toBe("Small");
    });

    test.each([
      ["", false],
      [", also where setting the same value again does nothing", true],
    ])("a reset empties an answer that is only half typed%s", async (_, skipsSameValue) => {
      if (skipsSameValue) skipSameValues();
      const { root, named, save, errorOf } = open({
        fields: [
          { name: "seats", label: "Seats", type: "number" },
          { name: "leave", label: "Leave", type: "date-range" },
          { name: "call", label: "Call", type: "date-time" },
        ],
      });
      const isHalf = (name: string) => named(name).validity.badInput;
      await userEvent.click(named("seats"));
      await userEvent.keyboard("1e");
      for (const name of ["leave.end", "call"]) {
        named(name).focus();
        await userEvent.keyboard("10");
      }
      await save();
      await expect.poll(() => errorOf("seats")).toBe("Enter a number");
      expect(["seats", "leave.end", "call"].map(isHalf)).toEqual([true, true, true]);
      root.reset();
      await expect.poll(() => errorOf("seats")).toBeUndefined();
      expect(["seats", "leave.end", "call"].map(isHalf)).toEqual([false, false, false]);
    });

    test.each<[string, Field, string, string]>([
      [
        "a required date",
        { name: "due", label: "Due", type: "date", required: true },
        "due",
        "Enter a date",
      ],
      ["an optional date", { name: "due", label: "Due", type: "date" }, "due", "Enter a date"],
      [
        "an optional date and time",
        { name: "due", label: "Due", type: "date-time" },
        "due",
        "Enter a date and a time",
      ],
      [
        "an optional date range",
        { name: "due", label: "Due", type: "date-range" },
        "due.start",
        "Choose the first and the last day",
      ],
    ])("keeps %s that is half typed, and says so", async (_, field, name, message) => {
      const onSave = vi.fn<Save>();
      const { root, named, save } = open({ fields: [field], onSave });
      named(name).focus();
      await userEvent.keyboard("10");
      for (let tries = 0; tries < 2; tries += 1) {
        await save();
        await expect.poll(() => root.querySelector("[class$=__error]")?.textContent).toBe(message);
        expect(named(name).validity.badInput).toBe(true);
      }
      expect(onSave).not.toHaveBeenCalled();
    });

    test("does not save a date range away while one of its days is half deleted", async () => {
      const onSave = vi.fn<Save>();
      const { named, part } = open({
        fields: [formFixture[1], { name: "leave", label: "Leave", type: "date-range" }],
        defaultValues: { leave: ["2026-10-14", "2026-10-16"] },
        saveOn: "change",
        onSave,
      });
      for (const name of ["leave.start", "leave.end"]) {
        named(name).focus();
        await userEvent.keyboard("{Backspace}");
        expect(named(name).validity.badInput).toBe(true);
      }
      await userEvent.click(named("news"));
      await expect.poll(() => onSave.mock.calls.length).toBe(1);
      expect(onSave.mock.calls[0]).toMatchObject([
        { leave: ["2026-10-14", "2026-10-16"] },
        { changed: ["news"] },
      ]);
      expect(part("error")!.textContent).toBe("Choose the first and the last day");
      expect(named("leave.end").validity.badInput).toBe(true);
    });

    test("offers and saves an answer that has left the options", async () => {
      const onSave = vi.fn<Save>();
      const { root, save } = open({
        fields: [
          { name: "team", label: "Team", type: "choice", options: ["Design"], control: "select" },
          { name: "days", label: "Days", type: "choices", options: ["Monday", "Tuesday"] },
        ],
        defaultValues: { team: "Research", days: ["Sunday"] },
        onSave,
      });
      expect(new FormData(root).get("team")).toBe("Research");
      await userEvent.click(page.elementLocator(root).getByLabelText("Monday"));
      await save();
      await expect
        .poll(() => onSave.mock.calls[0]?.[0])
        .toEqual({ team: "Research", days: ["Monday", "Sunday"] });
    });

    test("turns every control off when disabled", () => {
      const { root } = open({
        fields: formKinds,
        disabled: true,
        defaultValues: { stops: [{ city: "Pune" }] },
      });
      const controls = root.querySelectorAll<HTMLInputElement>("input, select, textarea, button");
      expect([...controls].filter((control) => !control.matches(":disabled"))).toEqual([]);
    });
  });

  describe("Form problems", () => {
    test("a failed submit focuses the list of errors every time, and each link its field", async () => {
      const onSave = vi.fn<Save>();
      const stray = document.body.appendChild(document.createElement("button"));
      stray.id = "title";
      const { root, named, part, save, errorOf } = open({ fields: formKinds, onSave });
      await userEvent.fill(named("email"), "ada");
      await save();
      await expect.poll(() => document.activeElement).toBe(part("summary") ?? "no summary");
      const links = () => [...root.querySelectorAll<HTMLElement>(".culmen-error-summary__link")];
      expect(links().map(({ textContent }) => textContent)).toEqual([
        "Title: Enter an answer",
        "Email: Enter an email address, like name@example.com",
        "Size: Choose an answer",
      ]);
      expect(errorOf("title")).toBe("Enter an answer");
      await userEvent.click(links()[0]!);
      expect(document.activeElement).toBe(named("title"));
      await userEvent.keyboard("Offsite");
      await expect.poll(() => links().length).toBe(2);
      expect(errorOf("title")).toBeUndefined();
      await save();
      await expect.poll(() => document.activeElement).toBe(part("summary") ?? "no summary");
      await userEvent.click(links()[1]!);
      expect(document.activeElement).toBe(named("size"));
      expect(onSave).not.toHaveBeenCalled();
    });

    test("without the list, focus goes to the first wrong field, which speaks when it has it", async () => {
      const { root, named, part, save } = open({ summary: false });
      await save();
      await expect.poll(() => document.activeElement).toBe(named("name"));
      expect(part("summary")).toBeNull();
      root.requestSubmit();
      await expect.poll(heard, speech).toContain("now: Enter an answer");
    });

    test("shows a problem on leaving a field when asked to, without the list", async () => {
      const { named, part, errorOf } = open({ showErrors: "blur" });
      await userEvent.click(named("name"));
      await userEvent.click(named("news"));
      await expect.poll(() => errorOf("name")).toBe("Enter an answer");
      expect(part("summary")).toBeNull();
    });

    test("shows the answer of the app's own check", async () => {
      const { save, errorOf } = open({
        defaultValues: { name: "Ada" },
        check: ({ name }) => (name === "Ada" ? { name: "Use your full name." } : undefined),
      });
      await save();
      await expect.poll(() => errorOf("name")).toBe("Use your full name.");
    });

    test("shows errors that are known when it is drawn, and later ones", () => {
      const { part, errorOf, alert } = open({
        errors: [{ field: "name", message: "Taken" }, { message: "Your message was not sent." }],
      });
      expect(errorOf("name")).toBe("Taken");
      expect(part("summary")!.textContent).toContain("Taken");
      expect(alert()).toBe("Your message was not sent.");
    });

    test("puts server errors on their fields, and keeps the answers", async () => {
      const { named, save, errorOf, alert, part } = open({
        defaultValues: { name: "Ada" },
        onSave: () => ({
          errors: [{ field: "name", message: "Taken" }, { message: "Try another plan." }],
        }),
      });
      await save();
      await expect.poll(() => errorOf("name")).toBe("Taken");
      expect(document.activeElement).toBe(part("summary"));
      expect(alert()).toBe("Try another plan.");
      expect(named("name").value).toBe("Ada");
      await expect.poll(heard, speech).toContain("now: Try another plan.");
    });

    test("says that a save which throws did not work, and keeps the answers", async () => {
      vi.stubGlobal("reportError", vi.fn());
      const { named, save, alert, status } = open({
        defaultValues: { name: "Ada" },
        onSave: () => Promise.reject(new Error("offline")),
      });
      await userEvent.fill(named("name"), "Grace");
      await save();
      await expect.poll(alert).toContain("This was not saved.");
      expect(status()).toBe("Not saved");
      expect(named("name").value).toBe("Grace");
      await expect.poll(heard, speech).toEqual([expect.stringMatching(/^now: This was not saved/)]);
    });

    test("sends focus to its own fields when two forms ask for the same thing", async () => {
      open({ onSave: () => {} });
      const second = open({ onSave: () => {} });
      await second.save();
      await expect.poll(() => document.activeElement).toBe(second.part("summary") ?? "none");
      await userEvent.click(second.root.querySelector(".culmen-error-summary__link")!);
      expect(document.activeElement).toBe(second.named("name"));
    });
  });

  describe("Form saving", () => {
    test("ignores a second submit while it saves, then says that it saved", async () => {
      const { promise, resolve } = later();
      const onSave = vi.fn<Save>(() => promise);
      const { root, part, save, status } = open({ defaultValues: { name: "Ada" }, onSave });
      await save();
      await expect.poll(() => part("submit")!.hasAttribute("data-loading")).toBe(true);
      root.requestSubmit();
      resolve();
      await expect.poll(status).toBe("Saved");
      expect(part("submit")!.hasAttribute("data-loading")).toBe(false);
      expect(onSave).toHaveBeenCalledTimes(1);
      await expect.poll(heard, speech).toEqual(["next: Saved"]);
    });

    test("asks before the page closes until everything is saved, and lets the app go sooner", async () => {
      const { promise, resolve } = later();
      const onDirtyChange = vi.fn();
      const { named, save, status } = open({ onSave: () => promise, onDirtyChange });
      expect(leavesFreely()).toBe(true);
      await userEvent.fill(named("name"), "Ada");
      await expect.poll(leavesFreely).toBe(false);
      await save();
      await expect.poll(() => onDirtyChange.mock.calls).toEqual([[true], [false]]);
      expect(leavesFreely()).toBe(false);
      resolve();
      await expect.poll(status).toBe("Saved");
      await expect.poll(leavesFreely).toBe(true);
    });

    test("saves on the first press, although an error that shows then moves the button", async () => {
      const onSave = vi.fn<Save>();
      const { named, part, errorOf } = open({ showErrors: "blur", onSave });
      await userEvent.click(named("name"));
      const button = part("submit")!;
      const before = button.getBoundingClientRect().top;
      await userEvent.click(button);
      await expect.poll(() => errorOf("name")).not.toBe("");
      expect(button.getBoundingClientRect().top).toBeGreaterThan(before);
      await expect.poll(() => part("problems")).not.toBeNull();
      expect(onSave).not.toHaveBeenCalled();
    });

    test.each<[string, number, (button: HTMLElement) => void]>([
      ["the button moves", 1, (button) => (button.style.marginBlockStart = "4rem")],
      ["the page scrolls", 0, () => scrollBy(0, 40)],
      ["the button is hidden", 0, (button) => (button.style.display = "none")],
      [
        "the button is invisible",
        0,
        (button) => (button.style.cssText = "margin: 4rem; opacity: 0"),
      ],
      ["the button leaves the page", 0, (button) => button.parentElement!.replaceChildren()],
    ])("a press during which %s clicks %i times", (_, clicks, move) => {
      const { root, part } = open();
      root.style.marginBlock = "150vh";
      const button = part("submit")!;
      const onClick = vi.fn((event: Event) => event.preventDefault());
      button.addEventListener("click", onClick);
      onTestFinished(() => scrollTo(0, 0));
      pressWhile(button, () => move(button));
      expect(onClick).toHaveBeenCalledTimes(clicks);
    });

    test("saves text on change that something other than typing put in", async () => {
      const onSave = vi.fn<Save>();
      const { named } = open({ saveOn: "change", onSave });
      const input = named("name") as HTMLInputElement;
      input.value = "Ada";
      input.dispatchEvent(new InputEvent("input", { bubbles: true }));
      await expect.poll(() => onSave.mock.calls.at(-1)?.[0]).toMatchObject({ name: "Ada" });
    });

    test("saving on change sends a choice at once, and text on leaving it or on Enter", async () => {
      const { promise, resolve } = later();
      const onSave = vi.fn<Save>(() => promise);
      const { named, status, part } = open({
        saveOn: "change",
        defaultValues: { name: "Ada" },
        onSave,
      });
      expect(part("submit")).toBeNull();
      await userEvent.click(named("news"));
      await expect.poll(status).toBe("Saving");
      resolve();
      await expect.poll(status).toBe("Saved");
      await userEvent.fill(named("name"), "Grace");
      expect(onSave).toHaveBeenCalledTimes(1);
      await userEvent.click(named("news"));
      await expect.poll(() => onSave.mock.calls.length).toBe(3);
      expect(onSave.mock.calls.map(([, { changed }]) => changed)).toEqual([
        ["news"],
        ["name"],
        ["news"],
      ]);
      await userEvent.click(named("name"));
      await userEvent.keyboard("{End} H{Enter}");
      await expect.poll(() => onSave.mock.calls.at(-1)![0]).toMatchObject({ name: "Grace H" });
      expect(document.activeElement).toBe(named("name"));
    });

    test("the command key and Enter in a long text submit, or save when saving on change", async () => {
      const onSave = vi.fn<Save>();
      const fields = formKinds.filter(({ name }) => name === "notes");
      const { named } = open({ fields, onSave });
      await userEvent.type(named("notes"), `One{Enter}two${commandEnter}`);
      await expect.poll(() => onSave.mock.calls.at(-1)?.[0]).toMatchObject({ notes: "One\ntwo" });
      const saving = open({ fields, saveOn: "change", onSave });
      await userEvent.type(saving.named("notes"), `Three${commandEnter}`);
      await expect.poll(() => onSave.mock.calls.at(-1)?.[0]).toMatchObject({ notes: "Three" });
      expect(onSave).toHaveBeenCalledTimes(2);
      expect(document.activeElement).toBe(saving.named("notes"));
    });

    test("saving on change waits for the person to leave a text in a shadow root", async () => {
      const onSave = vi.fn<Save>();
      const host = document.body.appendChild(document.createElement("div"));
      const inside = host
        .attachShadow({ mode: "open" })
        .appendChild(document.createElement("main"));
      const { named } = open({ saveOn: "change", onSave }, inside);
      named("name").focus();
      await userEvent.keyboard("Ada");
      await expect.poll(() => named("name").value).toBe("Ada");
      expect(onSave).not.toHaveBeenCalled();
      named("name").blur();
      await expect.poll(() => onSave.mock.calls.map(([{ name }]) => name)).toEqual(["Ada"]);
    });

    test("saving on change waits for the person to leave a day, although the browser hides the focus while it tells the change", async () => {
      const onSave = vi.fn<Save>();
      const { named } = open({
        fields: [
          { name: "due", label: "Due", type: "date" },
          { name: "leave", label: "Leave", type: "date-range" },
        ],
        defaultValues: { leave: ["2026-10-14", "2026-10-16"] },
        saveOn: "change",
        onSave,
      });
      for (const [name, day] of [
        ["due", "2026-10-20"],
        ["leave.start", "2026-10-15"],
      ] as const) {
        named(name).focus();
        const showFocus = hideFocus();
        setDay(named(name), day);
        await new Promise((resolve) => setTimeout(resolve, 50));
        showFocus();
        expect(onSave).not.toHaveBeenCalled();
        named(name).blur();
        await expect.poll(() => onSave.mock.calls.length).toBe(1);
        expect(onSave.mock.calls[0]![0]).toMatchObject({ due: "2026-10-20" });
        onSave.mockClear();
      }
    });

    test("saving on change waits for the person to leave two typed days", async () => {
      const onSave = vi.fn<Save>();
      const { named } = open({
        fields: [{ name: "leave", label: "Leave", type: "date-range" }],
        saveOn: "change",
        defaultValues: { leave: ["2026-10-14", "2026-10-16"] },
        onSave,
      });
      named("leave.start").focus();
      await userEvent.fill(named("leave.start"), "2026-10-15");
      await expect.poll(() => named("leave.start").value).toBe("2026-10-15");
      named("leave.end").focus();
      await userEvent.fill(named("leave.end"), "2026-10-17");
      await expect.poll(() => named("leave.end").value).toBe("2026-10-17");
      expect(onSave).not.toHaveBeenCalled();
      named("leave.end").blur();
      await expect
        .poll(() => onSave.mock.calls.map(([{ leave }]) => leave))
        .toEqual([["2026-10-15", "2026-10-17"]]);
    });

    test("saving on change forgets an answer that the person took back", async () => {
      const onSave = vi.fn<Save>();
      const { named, status } = open({
        fields: [...formFixture, { name: "note", label: "Note", type: "text" }],
        saveOn: "change",
        onSave,
      });
      await userEvent.fill(named("note"), "secret");
      await userEvent.click(named("name"));
      await expect.poll(status).toBe("Not saved yet. Fill in Name first.");
      await userEvent.clear(named("note"));
      await userEvent.fill(named("name"), "Ada");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => onSave.mock.calls.length).toBe(1);
      expect(onSave.mock.calls[0]![0]).toEqual({ name: "Ada", news: false });
    });

    test("saving on change says which required answer it waits for", async () => {
      const onSave = vi.fn<Save>();
      const { named, status } = open({ saveOn: "change", onSave });
      await userEvent.click(named("news"));
      await expect.poll(status).toBe("Not saved yet. Fill in Name first.");
      expect(onSave).not.toHaveBeenCalled();
      await expect.poll(heard, speech).toEqual(["next: Not saved yet. Fill in Name first."]);
      await userEvent.fill(named("name"), "Ada");
      await userEvent.keyboard("{Enter}");
      await expect.poll(status).toBe("Saved");
      expect(onSave.mock.calls[0]![0]).toEqual({ name: "Ada", news: true });
    });

    test("saving on change says what the server refused", async () => {
      const { named, status, errorOf, part } = open({
        saveOn: "change",
        defaultValues: { name: "Ada" },
        onSave: ({ name }) =>
          name === "Bo" ? { errors: [{ field: "name", message: "Taken" }] } : undefined,
      });
      await userEvent.fill(named("name"), "Bo");
      await userEvent.click(named("news"));
      await expect.poll(() => errorOf("name")).toBe("Taken");
      expect(status()).toBe("Not saved");
      expect(part("summary")).toBeNull();
      await expect.poll(heard, speech).toContain("now: Not saved. Taken");
    });

    test("saving on change finishes when the form goes away, with the text still being typed", async () => {
      const { promise, resolve } = later();
      const signals: AbortSignal[] = [];
      const onSave = vi.fn<Save>((_, { signal }) => {
        signals.push(signal);
        return promise;
      });
      const host = document.body.appendChild(document.createElement("main"));
      const dispose = render({ saveOn: "change", defaultValues: { name: "Ada" }, onSave }, host);
      await userEvent.click(host.querySelector('[name="news"]')!);
      await userEvent.fill(host.querySelector('[name="name"]')!, "Grace");
      dispose();
      expect(signals[0]!.aborted).toBe(false);
      resolve();
      await expect.poll(() => onSave.mock.calls.at(-1)![0]).toEqual({ name: "Grace", news: true });
    });

    test("aborts a submitted save when the form goes away", async () => {
      const onSave = vi.fn<Save>(() => new Promise(() => {}));
      const host = document.body.appendChild(document.createElement("main"));
      const dispose = render({ defaultValues: { name: "Ada" }, onSave }, host);
      host.querySelector("form")!.requestSubmit();
      await expect.poll(() => onSave.mock.calls.length).toBe(1);
      dispose();
      expect(onSave.mock.calls[0]![1].signal.aborted).toBe(true);
    });

    test("says nothing about unsaved answers to the app once the form is gone", async () => {
      const onDirtyChange = vi.fn();
      const onSave = vi.fn<Save>(() => new Promise(() => {}));
      const host = document.body.appendChild(document.createElement("main"));
      const dispose = render({ onSave, onDirtyChange }, host);
      await userEvent.fill(host.querySelector('[name="name"]')!, "Ada");
      host.querySelector("form")!.requestSubmit();
      await expect.poll(() => onDirtyChange.mock.calls).toEqual([[true], [false]]);
      dispose();
      expect(onDirtyChange.mock.calls).toEqual([[true], [false]]);
    });

    test("saving on change leaves a conflict alone until the person keeps their own answer", async () => {
      const onSave = vi
        .fn<Save>()
        .mockReturnValueOnce({ conflict: { values: { name: "Lovelace" } } });
      const { named, press, part, status } = open({
        fields: [...formFixture, { name: "note", label: "Note", type: "text" }],
        saveOn: "change",
        defaultValues: { name: "Ada" },
        onSave,
      });
      await userEvent.fill(named("name"), "Ada L");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => part("theirs")?.textContent).toContain("Their answer: Lovelace");
      await userEvent.click(named("note"));
      await userEvent.keyboard("New{Enter}");
      await expect.poll(() => onSave.mock.calls.length).toBe(2);
      expect(onSave.mock.calls[1]).toMatchObject([{ name: "Lovelace" }, { changed: ["note"] }]);
      expect(named("name").value).toBe("Ada L");
      await press("Keep mine");
      await expect.poll(status).toBe("Saved");
      expect(onSave.mock.calls[2]).toMatchObject([{ name: "Ada L" }, { changed: ["name"] }]);
      expect(document.activeElement).toBe(named("name"));
      expect(part("theirs")).toBeNull();
    });

    test("saving on change asks again when the server repeats a conflict", async () => {
      const onSave = vi.fn<Save>(() => ({ conflict: { values: { name: "Lovelace" } } }));
      const { named, press, part } = open({
        saveOn: "change",
        defaultValues: { name: "Ada" },
        onSave,
      });
      await userEvent.fill(named("name"), "Ada L");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => part("theirs")).not.toBeNull();
      await press("Keep mine");
      await expect.poll(() => onSave.mock.calls.length).toBe(2);
      await expect.poll(() => part("theirs")?.textContent).toContain("Keep mine");
      expect(part("theirs")!.textContent).toContain("Use theirs");
      expect(onSave).toHaveBeenCalledTimes(2);
    });

    test("keeps both answers in a conflict until the person takes theirs", async () => {
      const onSave = vi.fn<Save>(() => ({
        conflict: { by: "Grace", values: { name: "Lovelace", news: true } },
      }));
      const { named, save, press, part, alert } = open({ defaultValues: { name: "Ada" }, onSave });
      await userEvent.fill(named("name"), "Ada L");
      await save();
      await expect.poll(alert).toMatch(/^Grace changed this while you were editing/);
      expect(named("name").value).toBe("Ada L");
      expect(named("news").checked).toBe(true);
      expect(part("theirs")!.textContent).toContain("Their answer: Lovelace");
      expect(part("theirs")!.textContent).not.toContain("Keep mine");
      await expect.poll(heard, speech).toEqual([expect.stringMatching(/^now: Grace changed/)]);
      await press("Use theirs");
      await expect.poll(() => named("name").value).toBe("Lovelace");
      expect(document.activeElement).toBe(named("name"));
      expect(part("theirs")).toBeNull();
      expect(alert()).toBeUndefined();
    });
  });

  describe("Form lists", () => {
    const stops = {
      fields: [formKinds.at(-1)!],
      defaultValues: { stops: [{ city: "Pune" }, { city: "Nashik" }] },
    };

    test("removes a row and saves the others", async () => {
      const onSave = vi.fn<Save>();
      const { named, save, press } = open({ ...stops, onSave });
      await press("Change Stop 1");
      await userEvent.click(page.getByRole("menuitem", { name: "Remove" }));
      await expect.poll(() => named("stops.0.city").value).toBe("Nashik");
      await save();
      await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({ stops: [{ city: "Nashik" }] });
    });

    test("adds a row of dates without a warning in the console", async () => {
      const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
      onTestFinished(() => reports.forEach((report) => report.mockRestore()));
      const { named, press } = open({
        fields: [
          {
            name: "stops",
            label: "Stops",
            type: "list",
            addLabel: "Add stop",
            fields: [
              { name: "city", label: "City", type: "text" },
              { name: "leaves", label: "Leaves", type: "date-time" },
              { name: "stay", label: "Stay", type: "date-range" },
            ],
          },
        ],
      });
      await press("Add stop");
      await expect.poll(() => named("stops.0.city")).toBe(document.activeElement);
      expect(reports.flatMap(({ mock }) => mock.calls)).toEqual([]);
    });

    test("an error of a row links to its own field, also after the row moves", async () => {
      const { root, named, save, errorOf } = open(stops);
      await userEvent.clear(named("stops.1.city"));
      await save();
      await expect.poll(() => errorOf("stops.1.city")).toBe("Enter an answer");
      root.querySelectorAll<HTMLElement>(".culmen-field-list__menu")[1]!.focus();
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await expect.poll(() => named("stops.1.city").value).toBe("Pune");
      expect(errorOf("stops.0.city")).toBe("Enter an answer");
      expect(root.querySelector(".culmen-error-summary__link")!.textContent).toBe(
        "Stop 1, City: Enter an answer",
      );
      await userEvent.click(root.querySelector(".culmen-error-summary__link")!);
      expect(document.activeElement).toBe(named("stops.0.city"));
    });
  });

  describe("Form steps", () => {
    const steps = { fields: formStepFields, steps: formSteps, submitLabel: "Send" };

    test("checks only the open step, and moves focus to the heading of the next", async () => {
      const onSave = vi.fn<Save>();
      const { named, press, part } = open({ ...steps, onSave });
      const heading = () => part("step-title")!;
      expect(heading().textContent).toBe("About you");
      await press("Continue");
      await expect.poll(() => document.activeElement).toBe(part("summary") ?? "no summary");
      await userEvent.fill(named("name"), "Ada");
      await press("Continue");
      await expect.poll(() => document.activeElement).toBe(heading());
      expect(heading().textContent).toBe("Your trip");
      expect(part("summary")).toBeNull();
      await userEvent.fill(named("city"), "Pune");
      await press("Back");
      await expect.poll(() => heading().textContent).toBe("About you");
      expect(named("name").value).toBe("Ada");
      await press("Continue");
      await expect.poll(() => named("city")?.value).toBe("Pune");
      await press("Continue");
      await expect.poll(() => heading().textContent).toBe("Check your answers");
      const answers = [...document.querySelectorAll("dd")].map(({ textContent }) => textContent);
      expect(answers).toEqual(["Ada", "Pune"]);
      await press("Send");
      await expect.poll(() => onSave.mock.calls[0]?.[0]).toEqual({ name: "Ada", city: "Pune" });
    });

    test("saving on change continues one step, although a later one is not filled in", async () => {
      const { named, press, part } = open({ ...steps, saveOn: "change" });
      await userEvent.fill(named("name"), "Ada");
      await press("Continue");
      await expect.poll(() => part("step-title")!.textContent).toBe("Your trip");
      expect(part("summary")).toBeNull();
    });

    test("the review leads back to a step", async () => {
      const { named, press } = open({
        ...steps,
        defaultStep: 2,
        defaultValues: { name: "Ada", city: "Pune" },
      });
      await press("Change Trip");
      await expect.poll(() => named("city")?.value).toBe("Pune");
    });

    test("an error from the server opens the step of its field", async () => {
      const { named, press, part, errorOf } = open({
        ...steps,
        defaultStep: 2,
        defaultValues: { name: "Ada", city: "Pune" },
        onSave: () => ({ errors: [{ field: "name", message: "Taken" }] }),
      });
      await press("Send");
      await expect.poll(() => named("name") && errorOf("name")).toBe("Taken");
      expect(document.activeElement).toBe(part("summary"));
    });
  });

  describe("Form accessibility", () => {
    const states: [string, FormContract][] = [
      ["every type of field", { fields: formKinds, title: "Trip", description: "Plan it." }],
      ["a step", { fields: formStepFields, steps: formSteps }],
      ["a review", { fields: formStepFields, steps: formSteps, defaultStep: 2 }],
    ];

    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test.each(states)("%s passes axe", async (_, props) => {
        document.body.dataset.mode = mode;
        open(props);
        await expectNoAxeViolations();
      });

      test("errors and a conflict pass axe", async () => {
        document.body.dataset.mode = mode;
        const wrong = open({ fields: formKinds, title: "Trip" });
        await wrong.save();
        await expect.poll(() => wrong.part("summary")).not.toBeNull();
        const { named, save, part } = open(
          { onSave: () => ({ conflict: { values: { name: "Lovelace" } } }), title: "Invoice" },
          wrong.root.parentElement!,
        );
        await userEvent.fill(named("name"), "Ada");
        await save();
        await expect.poll(() => part("theirs")).not.toBeNull();
        await expectNoAxeViolations();
      });
    });

    test("a title names the form", () => {
      const { root } = open({ title: "Trip" });
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Trip",
      );
    });
  });
}

export type SharedFormHand = ReturnType<typeof openForm>["you"];

type RenderShared = (you: SharedFormHand, container: HTMLElement) => () => void;

export function describeSharedForm(render: RenderShared) {
  const open = () => {
    const opened = openForm();
    const host = document.createElement("main");
    document.body.append(host);
    const dispose = render(opened.you, host);
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    const input = (name: string) =>
      host.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
    const peopleAt = (label: string) =>
      [...host.querySelectorAll(".culmen-form__people")].find(({ parentElement }) =>
        parentElement!.textContent.startsWith(label),
      )?.textContent;
    const placeOfYou = () =>
      opened.tom.people.others().find(({ id }) => id === "you")?.place ?? null;
    return { ...opened, host, input, peopleAt, placeOfYou };
  };

  describe("Form with others in it", () => {
    test("two people write in one text, and the caret keeps its place", async () => {
      const { you, tom, input } = open();
      const notes = input("notes");
      await userEvent.click(notes);
      notes.setSelectionRange(14, 14);
      await userEvent.keyboard(" too");
      tom.answer({ ...tom.read(), notes: `Bring coats. ${tom.read().notes}` });
      await expect
        .poll(() => notes.value)
        .toBe("Bring coats. Tables outside too. Music from seven.");
      await userEvent.keyboard("!");
      await expect
        .poll(() => tom.read().notes)
        .toBe("Bring coats. Tables outside too!. Music from seven.");
      while (you.steps.undo());
      await expect.poll(() => notes.value).toBe("Bring coats. Tables outside. Music from seven.");
    });

    test("a change that arrives while an input method writes waits for it", async () => {
      const { you, tom, input } = open();
      const title = input("title");
      title.focus();
      title.setSelectionRange(13, 13);
      const compose = (type: string) =>
        title.dispatchEvent(new CompositionEvent(type, { bubbles: true }));
      const write = (text: string) => {
        title.value = `Summer dinner${text}`;
        title.dispatchEvent(
          new InputEvent("input", {
            bubbles: true,
            isComposing: true,
            inputType: "insertCompositionText",
          }),
        );
      };
      compose("compositionstart");
      write("に");
      tom.answer({ ...tom.read(), title: `Our ${you.read().title}` });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(title.value).toBe("Summer dinnerに");
      write("にほ");
      await expect.poll(() => tom.read().title).toBe("Our Summer dinnerにほ");
      expect(title.value).toBe("Summer dinnerにほ");
      write("日本");
      compose("compositionend");
      await expect.poll(() => title.value).toBe("Our Summer dinner日本");
      expect(tom.read().title).toBe("Our Summer dinner日本");
      expect(title.selectionStart).toBe(title.value.length);
    });

    test("answers given while apart all stay", async () => {
      const { you, tom, planner, host, input, leave, comeBack } = open();
      leave();
      await userEvent.fill(input("title"), "Autumn dinner");
      tom.answer({ ...tom.read(), room: "Library" });
      planner.answer({ ...planner.read(), guests: [{ name: "Ada Okafor" }, { name: "Tom" }] });
      comeBack();
      await expect.poll(() => host.querySelectorAll(".culmen-field-list input").length).toBe(2);
      await expect.poll(() => new FormData(input("title").form!).get("room")).toBe("Library");
      expect(input("title").value).toBe("Autumn dinner");
      expect(tom.read()).toEqual(you.read());
      expect(tom.read().title).toBe("Autumn dinner");
    });

    test("a field shows who is in it, and tells the others where the person is", async () => {
      const { tom, planner, host, input, peopleAt, placeOfYou } = open();
      tom.people.moveTo({ field: "notes" });
      planner.people.moveTo({ field: "guests" });
      await expect.poll(() => peopleAt("Notes")).toBe("Tom");
      await expect.poll(() => peopleAt("Guests")).toBe("Planner");
      const notes = document.getElementById(
        input("notes").getAttribute("aria-describedby")!.split(" ").at(-1)!,
      );
      expect(notes!.getAttribute("aria-label")).toBe("Also here: Tom");
      const guests = host.querySelector(".culmen-field-list")!.getAttribute("aria-describedby")!;
      expect(document.getElementById(guests.split(" ").at(-1)!)?.getAttribute("aria-label")).toBe(
        "Also here: Planner",
      );
      input("title").focus();
      await expect.poll(placeOfYou).toEqual({ field: "title" });
      host.querySelector<HTMLElement>(".culmen-field-list input")!.focus();
      await expect.poll(placeOfYou).toEqual({ field: "guests" });
      (document.activeElement as HTMLElement).blur();
      await expect.poll(placeOfYou).toBeNull();
      planner.people.moveTo(null);
      await expect.poll(() => peopleAt("Guests")).toBeUndefined();
      const { violations } = await axe.run(document.body);
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
  });
}
