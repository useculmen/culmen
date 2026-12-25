import "@culmen/css/time.css";
import { describeTime } from "@culmen/conformance/time";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { useFormat } from "../locale/use-format.ts";
import { Time } from "./time.tsx";

describeTime((props, container) => {
  const dispose = render(() => <Time {...props} />, container);
  flush();
  return dispose;
});

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const show = (element: () => JSX.Element) => {
  dispose = render(element, document.body);
  flush();
};

const times = () => [...document.querySelectorAll("time")];
const text = () => times()[0]!.textContent;

const start = new Date("2027-01-14T09:30:00Z");

const wait = (milliseconds: number) => {
  vi.advanceTimersByTime(milliseconds);
  flush();
};

const hideTab = (hidden: boolean) => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
  document.dispatchEvent(new Event("visibilitychange"));
  flush();
};

test("draws nothing for a value that is no date", () => {
  show(() => (
    <>
      <Time value="soon" />
      <Time value="2027-02-30" />
    </>
  ));
  expect(times()).toEqual([]);
});

test("shows the person's own time for a time zone that does not exist", () => {
  show(() => <Time value="2027-01-14" timeZone="Nowhere/Never" />);
  expect(text()).toBe("Jan 14, 2027");
});

test("counts every relative time on one timer, which stops with the last of them", () => {
  vi.useFakeTimers({ now: start });
  show(() => (
    <>
      <Time value={start} format="relative" />
      <Time value={start} format="relative" />
    </>
  ));
  expect(times().map((time) => time.textContent)).toEqual(["now", "now"]);
  expect(vi.getTimerCount()).toBe(1);
  wait(60_000);
  expect(times().map((time) => time.textContent)).toEqual(["1 minute ago", "1 minute ago"]);
  dispose!();
  dispose = undefined;
  expect(vi.getTimerCount()).toBe(0);
});

test("stops counting in a hidden tab and catches up when it shows", () => {
  vi.useFakeTimers({ now: start });
  show(() => <Time value={start} format="relative" />);
  hideTab(true);
  expect(vi.getTimerCount()).toBe(0);
  vi.setSystemTime(new Date(start.getTime() + 3_600_000));
  expect(text()).toBe("now");
  hideTab(false);
  expect(text()).toBe("1 hour ago");
  expect(vi.getTimerCount()).toBe(1);
});

test("starts no timer for an absolute time, and follows a changed format", () => {
  vi.useFakeTimers({ now: start });
  const [format, setFormat] = createSignal<"date" | "relative">("date");
  show(() => <Time value={start} format={format()} />);
  expect(vi.getTimerCount()).toBe(0);
  setFormat("relative");
  flush();
  expect(text()).toBe("now");
  expect(vi.getTimerCount()).toBe(1);
  setFormat("date");
  flush();
  expect(vi.getTimerCount()).toBe(0);
});

test("follows a new value and keeps its element", () => {
  const [value, setValue] = createSignal("2027-01-14");
  show(() => <Time value={value()} />);
  const time = times()[0]!;
  setValue("2027-03-02");
  flush();
  expect(times()[0]).toBe(time);
  expect(text()).toBe("Mar 2, 2027");
  expect(time.getAttribute("datetime")).toBe("2027-03-02");
});

test("writes in the language of the provider", () => {
  show(() => (
    <LocaleProvider locale="de-DE">
      <Time value="2027-01-14" format="date-long" />
    </LocaleProvider>
  ));
  expect(text()).toBe("14. Januar 2027");
});

function Written() {
  const format = useFormat();
  return (
    <p>
      {[
        format.date("2027-01-14", "date-long"),
        format.number(1234.5),
        format.number(3, { currency: "EUR" }),
        format.list(["Ada", "Grace"]),
      ].join("|")}
    </p>
  );
}

test("useFormat writes dates, numbers and lists in the language of the provider", () => {
  show(() => (
    <LocaleProvider locale="de-DE">
      <Written />
    </LocaleProvider>
  ));
  expect(document.querySelector("p")!.textContent).toBe(
    "14. Januar 2027|1.234,5|3,00\u00a0€|Ada und Grace",
  );
});
