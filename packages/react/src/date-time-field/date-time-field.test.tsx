import "@culmen/css/date-time-field.css";
import { describeDateTimeField } from "@culmen/conformance/date-time-field";
import { act, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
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
