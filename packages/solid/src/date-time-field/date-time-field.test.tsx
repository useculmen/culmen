import "@culmen/css/date-time-field.css";
import { describeDateTimeField } from "@culmen/conformance/date-time-field";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { DateTimeField } from "./date-time-field.tsx";

describeDateTimeField((props, container) => {
  const dispose = render(
    () => <DateTimeField {...props} locale="en-US" today="2026-10-09" defaultMonth="2026-10" />,
    container,
  );
  flush();
  return dispose;
});

const show = (view: () => JSX.Element) => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
};

const dateIn = (host: HTMLElement) =>
  host.querySelector<HTMLInputElement>(".culmen-date-picker__input")!;

const start = "2026-10-14T13:30:00.000Z";

test("forgets a half answer once the app has held another value", async () => {
  const [value, setValue] = createSignal<string | null>(null);
  const host = show(() => (
    <DateTimeField label="Starts" locale="en-US" timeZone="America/New_York" value={value()} />
  ));
  await userEvent.fill(dateIn(host), "10/20/2026");
  await userEvent.tab();
  expect(dateIn(host).value).toBe("10/20/2026");
  setValue(start);
  flush();
  expect(dateIn(host).value).toBe("10/14/2026");
  setValue(null);
  flush();
  expect(dateIn(host).value).toBe("");
});
