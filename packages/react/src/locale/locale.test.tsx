import { afterEach, expect, test } from "vitest";
import type { ReactNode } from "react";
import { Calendar } from "../calendar/calendar.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Dialog } from "../dialog/index.ts";
import { Select } from "../select/select.tsx";
import { mount } from "../story-support/mount.tsx";
import { LocaleProvider } from "./locale.tsx";

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const show = (element: ReactNode) => {
  dispose = mount(element, document.body);
};

const dialog = (closeLabel?: string) => (
  <Dialog.Root defaultOpen modal={false}>
    <Dialog.Content {...(closeLabel === undefined ? {} : { closeLabel })}>
      <Dialog.Title>Teilen</Dialog.Title>
    </Dialog.Content>
  </Dialog.Root>
);

const dismiss = () => document.querySelector(".culmen-dialog__dismiss");

test("a provider's message replaces the built-in text", () => {
  show(<LocaleProvider messages={{ "dialog.close": "Schließen" }}>{dialog()}</LocaleProvider>);
  expect(dismiss()).toHaveAccessibleName("Schließen");
});

test("a prop wins over a provider's message", () => {
  show(
    <LocaleProvider messages={{ "dialog.close": "Schließen" }}>
      {dialog("Dialog schließen")}
    </LocaleProvider>,
  );
  expect(dismiss()).toHaveAccessibleName("Dialog schließen");
});

test("a nested provider inherits the outer messages and locale", () => {
  show(
    <LocaleProvider locale="ar-EG" messages={{ "select.more": { other: "{count} أخرى" } }}>
      <LocaleProvider messages={{ "dialog.close": "إغلاق" }}>
        {dialog()}
        <Select multiple label="Role" items={["A", "B", "C"]} defaultValue={["A", "B", "C"]} />
      </LocaleProvider>
    </LocaleProvider>,
  );
  expect(dismiss()).toHaveAccessibleName("إغلاق");
  expect(document.querySelector(".culmen-select__value")!.textContent).toContain("١ أخرى");
});

test("a calendar and a date picker write dates for the locale of the app", () => {
  show(
    <LocaleProvider locale="de-DE">
      <Calendar mode="single" defaultMonth="2026-10" />
      <DatePicker label="Beginn" defaultValue="2026-10-09" />
    </LocaleProvider>,
  );
  expect(document.querySelector(".culmen-calendar")!.textContent).toMatch(/Oktober 2026.*Mo.*Di/);
  expect(document.querySelector<HTMLInputElement>(".culmen-date-picker__input")!.value).toBe(
    "09.10.2026",
  );
});
