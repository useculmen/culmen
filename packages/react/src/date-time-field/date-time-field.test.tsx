import "@culmen/css/date-time-field.css";
import { describeDateTimeField } from "@culmen/conformance/date-time-field";
import { defineFields } from "@culmen/core/engines/form";
import { act, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Form } from "../form/index.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { DateTimeField } from "./date-time-field.tsx";

describeDateTimeField(({ class: className, ...props }, container) =>
  mount(
    <DateTimeField
      {...props}
      className={className}
      locale="en-US"
      today="2026-10-09"
      defaultMonth="2026-10"
    />,
    container,
  ),
);

test("a server that does not know the time zone shows no wrong time", async () => {
  const value = "2026-10-14T13:30:00.000Z";
  const view = <DateTimeField label="Starts" name="start" locale="en-US" defaultValue={value} />;
  const form = document.body.appendChild(document.createElement("form"));
  form.innerHTML = renderToString(view);
  const inputs = () => [...form.querySelectorAll("input")].map((input) => input.value);
  expect(inputs().slice(0, 4)).toEqual(["", "", "", ""]);
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get("start")).toBe(value);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const recovered = vi.fn();
  const root = await act(async () => hydrateRoot(form, view, { onRecoverableError: recovered }));
  vi.unstubAllGlobals();
  onTestFinished(() => {
    root.unmount();
    form.remove();
  });
  expect(recovered).not.toHaveBeenCalled();
  await expect.poll(() => inputs()[0]).toBe(`10/${new Date(value).getDate()}/2026`);
  expect(inputs()[1]).not.toBe("");
  expect(new FormData(form).get("start")).toBe(value);
});

function show<T>(first: T, view: (given: T) => ReactNode) {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(first, view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return { host, set };
}

const dateIn = (host: HTMLElement) =>
  host.querySelector<HTMLInputElement>(".culmen-date-picker__input")!;

const start = "2026-10-14T13:30:00.000Z";

test("forgets a half answer once the app has held another value", async () => {
  const { host, set } = show<string | null>(null, (value) => (
    <DateTimeField label="Starts" locale="en-US" timeZone="America/New_York" value={value} />
  ));
  await userEvent.fill(dateIn(host), "10/20/2026");
  await userEvent.tab();
  expect(dateIn(host).value).toBe("10/20/2026");
  set(start);
  expect(dateIn(host).value).toBe("10/14/2026");
  set(null);
  expect(dateIn(host).value).toBe("");
});

function planner(given: {
  saveOn?: "submit" | "change";
  required?: boolean;
  onSave: (start: string | undefined) => void;
}) {
  const fields = defineFields([
    { name: "note", label: "Note", type: "text" },
    { name: "start", label: "Start", type: "date-time", required: given.required ?? false },
  ]);
  return (
    <Form
      fields={fields}
      defaultValues={{ start }}
      saveOn={given.saveOn ?? "change"}
      summary={false}
      onSave={(values) => given.onSave(values.start)}
      controls={{
        start: (control) => (
          <DateTimeField
            {...control}
            clearable
            locale="en-US"
            today="2026-10-09"
            timeZone="America/New_York"
            min="2026-10-13T13:30:00.000Z"
          />
        ),
      }}
    />
  );
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 50));

const messagesIn = (host: HTMLElement) =>
  [...host.querySelectorAll<HTMLElement>(".culmen-field__error, .culmen-form__error")].flatMap(
    (message) => (message.checkVisibility() ? [message.textContent] : []),
  );

const noteIn = (host: HTMLElement) => host.querySelector<HTMLInputElement>('[name="note"]')!;

const hourIn = (host: HTMLElement) =>
  host.querySelector<HTMLInputElement>(".culmen-time-field__segment")!;

const pickedDay = () => document.querySelector('[role="gridcell"][aria-label*="October 20"]');

const tooEarly = "Choose Oct 13, 2026, 9:30 AM or later.";

describe.each(["submit", "change"] as const)("in a Form that saves on %s", (saveOn) => {
  test.each([
    ["10/10/2026", false, tooEarly],
    ["10/10/2026", true, tooEarly],
    ["junk", false, "Enter a date and a time"],
    ["junk", true, "Enter a date and a time"],
  ])("%s is not saved over the last value (required: %s)", async (text, required, message) => {
    const onSave = vi.fn();
    const { host } = show(undefined, () => planner({ saveOn, required, onSave }));
    const form = host.querySelector("form")!;
    expect(new FormData(form).get("start")).toBe(start);
    expect(form.noValidate).toBe(true);
    await userEvent.fill(dateIn(host), text);
    if (saveOn === "submit") await userEvent.click(form.querySelector(".culmen-form__submit")!);
    else await userEvent.click(noteIn(host));
    await expect.poll(() => messagesIn(host)).toEqual([message]);
    expect(dateIn(host).value).toBe(text);
    expect(new FormData(form).get("start")).toBe("");
    form.requestSubmit();
    await expect.poll(() => document.activeElement).toBe(dateIn(host));
    await settled();
    expect(messagesIn(host)).toEqual([message]);
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.fill(dateIn(host), "10/20/2026");
    if (saveOn === "submit") await userEvent.click(form.querySelector(".culmen-form__submit")!);
    else await userEvent.click(noteIn(host));
    await expect.poll(() => onSave.mock.calls).toEqual([["2026-10-20T13:30:00.000Z"]]);
    expect(messagesIn(host)).toEqual([]);
  });
});

test("a Form does not save the last value away when only the time is emptied", async () => {
  const onSave = vi.fn();
  const { host } = show(undefined, () => planner({ onSave }));
  await userEvent.click(hourIn(host));
  await userEvent.keyboard("{Backspace}");
  await userEvent.click(noteIn(host));
  await expect.poll(() => messagesIn(host)).toHaveLength(1);
  await settled();
  expect(onSave).not.toHaveBeenCalled();
});

test("a Form saves a typed time once, when the person leaves the field", async () => {
  const onSave = vi.fn();
  const { host } = show(undefined, () => planner({ onSave }));
  await userEvent.click(hourIn(host));
  await userEvent.keyboard("{Backspace}1045AM");
  await settled();
  expect(onSave).not.toHaveBeenCalled();
  await userEvent.click(noteIn(host));
  await expect.poll(() => onSave.mock.calls).toEqual([["2026-10-14T14:45:00.000Z"]]);
});

const countPopoverFocus = () => {
  const matches = Element.prototype.matches;
  const spy = vi.spyOn(Element.prototype, "matches").mockImplementation(function (
    this: Element,
    selector: string,
  ) {
    return selector === ":focus-within"
      ? this.contains(document.activeElement)
      : matches.call(this, selector);
  });
  onTestFinished(() => spy.mockRestore());
};

test.each([
  ["", false],
  [", also where a popover counts as focus in its field", true],
])("a Form saves a day picked in the calendar at once%s", async (_, countsPopover) => {
  if (countsPopover) countPopoverFocus();
  const onSave = vi.fn();
  const { host } = show(undefined, () => planner({ onSave }));
  await userEvent.click(host.querySelector(".culmen-date-picker__trigger")!);
  await expect.poll(pickedDay).not.toBeNull();
  await userEvent.click(pickedDay()!);
  await expect.poll(() => onSave.mock.calls).toEqual([["2026-10-20T13:30:00.000Z"]]);
});

test("a Form saves an emptied date once the person leaves it", async () => {
  const onSave = vi.fn();
  const { host } = show(undefined, () => planner({ onSave }));
  await userEvent.click(page.getByRole("button", { name: "Clear" }));
  await userEvent.click(noteIn(host));
  await expect.poll(() => onSave.mock.calls).toEqual([[undefined]]);
  expect(messagesIn(host)).toEqual([]);
});

test("shows one message for a refused day in a Form while the calendar is open", async () => {
  const { host } = show(undefined, () => planner({ onSave: () => {} }));
  await userEvent.fill(dateIn(host), "10/10/2026");
  await userEvent.click(noteIn(host));
  await expect.poll(() => messagesIn(host)).toEqual([tooEarly]);
  await userEvent.click(host.querySelector(".culmen-date-picker__trigger")!);
  await expect.poll(() => host.querySelector('[aria-expanded="true"]')).not.toBeNull();
  await settled();
  expect(messagesIn(host)).toEqual([tooEarly]);
});
