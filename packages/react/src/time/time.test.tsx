import "@culmen/css/time.css";
import { describeTime } from "@culmen/conformance/time";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { cdp, server } from "vitest/browser";
import { LocaleProvider } from "../locale/locale.tsx";
import { useFormat } from "../locale/use-format.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Time } from "./time.tsx";

describeTime(({ class: className, ...props }, container) =>
  mount(<Time {...props} className={className} />, container),
);

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const newHost = () => document.body.appendChild(document.createElement("div"));

const show = (element: ReactNode) => {
  dispose = mount(element, newHost());
};

const times = () => [...document.querySelectorAll("time")];
const text = () => times()[0]!.textContent;

const start = new Date("2027-01-14T09:30:00Z");

const wait = (milliseconds: number) => flushSync(() => vi.advanceTimersByTime(milliseconds));

const hideTab = (hidden: boolean) => {
  vi.spyOn(document, "hidden", "get").mockReturnValue(hidden);
  flushSync(() => document.dispatchEvent(new Event("visibilitychange")));
};

test("draws nothing for a value that is no date", () => {
  show(
    <>
      <Time value="soon" />
      <Time value="2027-02-30" />
    </>,
  );
  expect(times()).toEqual([]);
});

test("shows the person's own time for a time zone that does not exist", () => {
  show(<Time value="2027-01-14" timeZone="Nowhere/Never" />);
  expect(text()).toBe("Jan 14, 2027");
});

test("counts every relative time on one timer, which stops with the last of them", () => {
  vi.useFakeTimers({ now: start });
  show(
    <>
      <Time value={start} format="relative" />
      <Time value={start} format="relative" />
    </>,
  );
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
  show(<Time value={start} format="relative" />);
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
  const changing = mountWith<"date" | "relative">(
    "date",
    (format) => <Time value={start} format={format} />,
    newHost(),
  );
  dispose = changing.dispose;
  expect(vi.getTimerCount()).toBe(0);
  changing.set("relative");
  expect(text()).toBe("now");
  expect(vi.getTimerCount()).toBe(1);
  changing.set("date");
  expect(vi.getTimerCount()).toBe(0);
});

test("follows a new value and keeps its element", () => {
  const changing = mountWith("2027-01-14", (value) => <Time value={value} />, newHost());
  dispose = changing.dispose;
  const time = times()[0]!;
  changing.set("2027-03-02");
  expect(times()[0]).toBe(time);
  expect(text()).toBe("Mar 2, 2027");
  expect(time.getAttribute("datetime")).toBe("2027-03-02");
});

test("writes in the language of the provider", () => {
  show(
    <LocaleProvider locale="de-DE">
      <Time value="2027-01-14" format="date-long" />
    </LocaleProvider>,
  );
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
  show(
    <LocaleProvider locale="de-DE">
      <Written />
    </LocaleProvider>,
  );
  expect(document.querySelector("p")!.textContent).toBe(
    "14. Januar 2027|1.234,5|3,00\u00a0€|Ada und Grace",
  );
});

test.runIf(server.browser === "chromium")(
  "hydrates a server's time without a warning, then shows the person's own",
  async () => {
    const element = <Time value="2027-01-14T23:30:00Z" format="time" />;
    const html = renderToString(element);
    expect(html).toContain("11:30 PM");
    await cdp().send("Emulation.setTimezoneOverride", { timezoneId: "Asia/Kolkata" });
    const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const root = hydrateRoot(host, element);
    await expect.poll(() => host.querySelector("time")!.textContent).toBe("5:00 AM");
    expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
    root.unmount();
    await cdp().send("Emulation.setTimezoneOverride", { timezoneId: "" });
  },
);

test("a date takes the person's language when the server wrote another", async () => {
  const element = <Time value="2027-01-14" />;
  const host = newHost();
  host.innerHTML = renderToString(element);
  const written = host.querySelector("time")!;
  const { title } = written;
  written.textContent = "14 janv. 2027";
  written.title = "jeudi 14 janvier 2027";
  const root = hydrateRoot(host, element);
  dispose = () => root.unmount();
  const time = () => host.querySelector("time")!;
  await expect.poll(() => time().textContent).toBe("Jan 14, 2027");
  expect(time().title).toBe(title);
});
