import "@culmen/css/dialog.css";
import { announce, sharedAnnouncer } from "@culmen/core";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { Dialog } from "./dialog/dialog.tsx";

let dispose: (() => void) | undefined;

const region = (politeness: string) =>
  document.querySelector<HTMLElement>(`[data-culmen-announcer="${politeness}"]`);

afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const useLiveRegions = () => vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");

test("notifies through the browser where it can, with the language of the speaker", async () => {
  const notify = vi.spyOn(Element.prototype as unknown as { ariaNotify: () => void }, "ariaNotify");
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
  sharedAnnouncer();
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
  announce("Name taken", { priority: "now" });
  await vi.waitFor(() => expect(region("assertive")!.textContent).toBe("Name taken"));
  expect(region("assertive")!.closest('[role="dialog"]')).not.toBeNull();
  expect(region("assertive")!.closest("[inert]")).toBeNull();
  document.querySelector<HTMLElement>(".culmen-dialog__close, [role=dialog] button")!.click();
  await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')).toBeNull());
  announce("Renamed", { priority: "now" });
  await vi.waitFor(() => expect(region("assertive")!.textContent).toBe("Renamed"));
  expect(region("assertive")!.parentElement).toBe(document.body);
});

test("gives two copies of the package one queue", async () => {
  const copy = (await import(
    /* @vite-ignore */ `${new URL("../../core/src/announce.ts", import.meta.url).href}?copy`
  )) as typeof import("@culmen/core");
  expect(copy.sharedAnnouncer).not.toBe(sharedAnnouncer);
  expect(copy.sharedAnnouncer()).toBe(sharedAnnouncer());
});
