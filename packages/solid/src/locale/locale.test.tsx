import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { Calendar } from "../calendar/calendar.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { DatePicker } from "../date-picker/date-picker.tsx";
import { Sources } from "../sources/sources.tsx";
import { LocaleProvider } from "./locale.tsx";

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

const copyButton = () =>
  document.querySelector(".culmen-code-block__copy")!.getAttribute("aria-label");

test("components use English without a provider", () => {
  dispose = render(() => <CodeBlock code="x" />, document.body);
  flush();
  expect(copyButton()).toBe("Copy");
});

test("a provider's message replaces the built-in string, and a prop still wins", () => {
  dispose = render(
    () => (
      <LocaleProvider locale="de-DE" messages={{ "codeBlock.copy": "Kopieren" }}>
        <CodeBlock code="x" />
        <CodeBlock code="y" copyLabel="Code kopieren" />
      </LocaleProvider>
    ),
    document.body,
  );
  flush();
  expect(
    [...document.querySelectorAll(".culmen-code-block__copy")].map((button) =>
      button.getAttribute("aria-label"),
    ),
  ).toEqual(["Kopieren", "Code kopieren"]);
});

test("a nested provider inherits the outer messages and locale", () => {
  dispose = render(
    () => (
      <LocaleProvider
        locale="ar-EG"
        messages={{ "sources.summary": { other: "{count} مصادر" }, "codeBlock.copy": "نسخ" }}
      >
        <LocaleProvider messages={{ "codeBlock.copy": "انسخ" }}>
          <CodeBlock code="x" />
          <Sources sources={[{ title: "A", url: "https://a.example" }]} />
        </LocaleProvider>
      </LocaleProvider>
    ),
    document.body,
  );
  flush();
  expect(copyButton()).toBe("انسخ");
  expect(document.querySelector(".culmen-sources__summary")!.textContent).toBe("١ مصادر");
});

test("strings follow the provider when its messages change", () => {
  const [label, setLabel] = createSignal("Kopieren");
  dispose = render(
    () => (
      <LocaleProvider messages={{ "codeBlock.copy": label() }}>
        <CodeBlock code="x" />
      </LocaleProvider>
    ),
    document.body,
  );
  flush();
  setLabel("Copier");
  flush();
  expect(copyButton()).toBe("Copier");
});

test("a calendar and a date picker write dates for the locale of the app", () => {
  dispose = render(
    () => (
      <LocaleProvider locale="de-DE">
        <Calendar mode="single" defaultMonth="2026-10" />
        <DatePicker label="Beginn" defaultValue="2026-10-09" />
      </LocaleProvider>
    ),
    document.body,
  );
  flush();
  expect(document.querySelector(".culmen-calendar")!.textContent).toMatch(/Oktober 2026.*Mo.*Di/);
  expect(document.querySelector<HTMLInputElement>(".culmen-date-picker__input")!.value).toBe(
    "09.10.2026",
  );
});
