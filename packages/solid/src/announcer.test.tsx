import "@culmen/css/dialog.css";
import { announce as notice } from "@culmen/core/engines/time-primitive";
import { announce, readableText, sharedAnnouncer } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { Dialog } from "./dialog/dialog.tsx";
import { createToaster, Toaster } from "./toast/toast.tsx";
import { LiveRegion } from "./live-region/live-region.tsx";

let dispose: (() => void) | undefined;

const region = (politeness: string) =>
  document.querySelector<HTMLElement>(`[data-culmen-announcer="${politeness}"]`);

afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const usePlatform = (name: string) => vi.spyOn(navigator, "platform", "get").mockReturnValue(name);

const useLiveRegions = () => usePlatform("MacIntel");

test("notifies through the browser where it can, with the language of the speaker", async () => {
  usePlatform("Win32");
  const notify = vi.fn<(this: Element, text: string, options: object) => void>();
  const own = Object.getOwnPropertyDescriptor(Element.prototype, "ariaNotify");
  Object.defineProperty(Element.prototype, "ariaNotify", { configurable: true, value: notify });
  onTestFinished(() => {
    if (own) Object.defineProperty(Element.prototype, "ariaNotify", own);
    else Reflect.deleteProperty(Element.prototype, "ariaNotify");
  });
  const host = document.createElement("p");
  host.lang = "de";
  document.body.append(host);
  announce("Gespeichert", { from: host, priority: "now" });
  await vi.waitFor(() => expect(notify).toHaveBeenCalledWith("Gespeichert", { priority: "high" }));
  expect(notify.mock.contexts[0]).toBe(region("assertive"));
  expect(region("assertive")!.lang).toBe("de");
  expect(region("assertive")!.textContent).toBe("");
});

test("writes to one shared live region where it cannot", async () => {
  useLiveRegions();
  announce("Saved");
  await vi.waitFor(() => expect(region("polite")?.textContent).toBe("Saved"), { timeout: 5000 });
  expect(document.querySelectorAll("[data-culmen-announcer]")).toHaveLength(2);
});

test("speaks from inside an open modal dialog, and from the page once it closes", async () => {
  useLiveRegions();
  announce("Opened");
  await vi.waitFor(() => expect(region("polite")!.textContent).toBe("Opened"), { timeout: 5000 });
  dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Rename</Dialog.Title>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>
    ),
    document.body,
  );
  flush();
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).not.toBeNull());
  const arrived: (string | null)[] = [];
  const observer = new MutationObserver((records) => {
    for (const { addedNodes } of records)
      for (const node of addedNodes) if (node === region("polite")) arrived.push(node.textContent);
  });
  observer.observe(document.querySelector('[role="dialog"]')!, { childList: true });
  announce("Name taken", { priority: "now" });
  await vi.waitFor(() => expect(region("assertive")!.textContent).toBe("Name taken"), {
    timeout: 5000,
  });
  observer.disconnect();
  expect(arrived).toEqual([""]);
  expect(region("assertive")!.closest('[role="dialog"]')).not.toBeNull();
  expect(region("assertive")!.closest("[inert]")).toBeNull();
  document.querySelector<HTMLElement>(".culmen-dialog__close, [role=dialog] button")!.click();
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
  announce("Renamed", { priority: "now" });
  await vi.waitFor(() => expect(region("assertive")!.textContent).toBe("Renamed"), {
    timeout: 5000,
  });
  expect(region("assertive")!.parentElement).toBe(document.body);
});

test("gives two copies of the package one queue", async () => {
  const copy = (await import(
    /* @vite-ignore */ `${new URL("../../core/src/announce.ts", import.meta.url).href}?copy`
  )) as typeof import("@culmen/core");
  expect(copy.sharedAnnouncer).not.toBe(sharedAnnouncer);
  expect(copy.sharedAnnouncer()).toBe(sharedAnnouncer());
});

test("a region reads every text in turn, and with a topic only the newest that waits", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  onTestFinished(() => void vi.useRealTimers());
  const [count, setCount] = createSignal(0);
  dispose = render(
    () => (
      <>
        <LiveRegion>{count() > 0 ? `Request ${count()}` : ""}</LiveRegion>
        <LiveRegion topic="results">{count() > 0 ? `${count()} results` : ""}</LiveRegion>
      </>
    ),
    document.body,
  );
  flush();
  announce("A message that is read first");
  vi.advanceTimersByTime(200);
  for (const next of [1, 2]) {
    setCount(next);
    flush();
    await Promise.resolve();
    vi.advanceTimersByTime(600);
  }
  vi.advanceTimersByTime(60_000);
  expect(
    sharedAnnouncer()
      .history()
      .map(({ text }) => text)
      .slice(-4),
  ).toEqual(["A message that is read first", "Request 1", "2 results", "Request 2"]);
});

test("reads a line break as a space", () => {
  const address = document.createElement("p");
  address.innerHTML = "12 Hill Road<br>Pune";
  document.body.append(address);
  onTestFinished(() => address.remove());
  expect(readableText(address).trim()).toBe("12 Hill Road Pune");
});

test("reads every toast in the same queue, and only the newest text of other parts", async () => {
  useLiveRegions();
  const toaster = createToaster();
  dispose = render(() => <Toaster toaster={toaster} />, document.body);
  flush();
  announce("A message that is read before all of the others", { priority: "now" });
  for (const say of [
    () => toaster("Saved"),
    () => notice("5 results"),
    () => toaster("Sent"),
    () => notice("4 results"),
  ]) {
    say();
    await new Promise((done) => setTimeout(done, 300));
  }
  expect(document.querySelectorAll("[data-ui-sdk-announcer][aria-live='off']")).toHaveLength(2);
  await expect
    .poll(
      () =>
        sharedAnnouncer()
          .history()
          .map(({ text }) => text)
          .slice(-4),
      { timeout: 15_000 },
    )
    .toEqual(["A message that is read before all of the others", "Saved", "4 results", "Sent"]);
}, 20_000);
