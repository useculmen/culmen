import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { browserStore } from "./browser-store.ts";

interface Choice {
  density: "compact" | "roomy";
}

const isChoice = (saved: unknown) =>
  typeof saved === "object" && saved !== null && "density" in saved;

const memory = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, text: string) => void items.set(key, text),
    removeItem: (key: string) => void items.delete(key),
    clear: () => items.clear(),
  };
};

let events: EventTarget;

beforeEach(() => {
  events = new EventTarget();
  vi.stubGlobal("localStorage", memory());
  vi.stubGlobal("sessionStorage", memory());
  vi.stubGlobal("addEventListener", events.addEventListener.bind(events));
  vi.stubGlobal("removeEventListener", events.removeEventListener.bind(events));
});

afterEach(() => vi.unstubAllGlobals());

const fromAnotherTab = (key: string | null) =>
  events.dispatchEvent(Object.assign(new Event("storage"), { key }));

const choices = (key = "choice", storage?: "local" | "session") =>
  browserStore<Choice>(key, {
    fallback: () => ({ density: "roomy" }),
    accept: isChoice,
    ...(storage && { storage }),
  });

test("reads the fallback until something is saved, as the same object", () => {
  const store = choices();
  expect(store.read()).toEqual({ density: "roomy" });
  expect(store.read()).toBe(store.read());
  expect(store.readOnServer()).toBe(store.read());
});

test("returns the same object until the saved text changes", () => {
  const store = choices();
  expect(store.write({ density: "compact" })).toBe(true);
  const read = store.read();
  expect(read).toEqual({ density: "compact" });
  expect(store.read()).toBe(read);
  store.write({ density: "compact" });
  expect(store.read()).toBe(read);
  store.write({ density: "roomy" });
  expect(store.read()).not.toBe(read);
  expect(store.readOnServer()).toEqual({ density: "roomy" });
});

test("reads the fallback for broken JSON and for a shape it refuses", () => {
  const store = choices();
  localStorage.setItem("choice", "{not json");
  expect(store.read()).toEqual({ density: "roomy" });
  localStorage.setItem("choice", '"compact"');
  expect(store.read()).toEqual({ density: "roomy" });
});

test("says when the browser refuses to save, and tells nobody", () => {
  const store = choices();
  const listener = vi.fn();
  const stop = store.subscribe(listener);
  localStorage.setItem = () => {
    throw new DOMException("full", "QuotaExceededError");
  };
  expect(store.write({ density: "compact" })).toBe(false);
  expect(listener).not.toHaveBeenCalled();
  expect(store.read()).toEqual({ density: "roomy" });
  stop();
});

test("refuses a value that JSON cannot hold, and keeps the saved one", () => {
  const store = browserStore<string | undefined>("word", {
    fallback: () => undefined,
    accept: (saved) => typeof saved === "string",
  });
  store.write("kept");
  expect(store.write(undefined)).toBe(false);
  expect(store.read()).toBe("kept");
});

test("works where storage is blocked or missing", () => {
  const store = choices();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get: () => {
      throw new DOMException("blocked", "SecurityError");
    },
  });
  expect(store.read()).toEqual({ density: "roomy" });
  expect(store.write({ density: "compact" })).toBe(false);
  expect(() => store.clear()).not.toThrow();
  vi.stubGlobal("localStorage", undefined);
  expect(store.write({ density: "compact" })).toBe(false);
});

test("tells every store of the key in this tab about a write and a clear", () => {
  const writer = choices();
  const reader = choices();
  const listener = vi.fn();
  const stop = reader.subscribe(listener);
  writer.write({ density: "compact" });
  expect(listener).toHaveBeenCalledTimes(1);
  expect(reader.read()).toEqual({ density: "compact" });
  writer.clear();
  expect(listener).toHaveBeenCalledTimes(2);
  expect(localStorage.getItem("choice")).toBeNull();
  expect(reader.read()).toEqual({ density: "roomy" });
  stop();
  writer.write({ density: "compact" });
  fromAnotherTab("choice");
  expect(listener).toHaveBeenCalledTimes(2);
});

test("follows another tab that saves the key or clears everything", () => {
  const store = choices();
  const listener = vi.fn();
  const stop = store.subscribe(listener);
  store.write({ density: "compact" });
  listener.mockClear();
  fromAnotherTab("other");
  expect(listener).not.toHaveBeenCalled();
  localStorage.clear();
  fromAnotherTab(null);
  expect(listener).toHaveBeenCalledOnce();
  expect(store.read()).toEqual({ density: "roomy" });
  stop();
});

test("keeps a session store apart from a local one of the same key", () => {
  const session = choices("choice", "session");
  const listener = vi.fn();
  const stop = choices().subscribe(listener);
  session.write({ density: "compact" });
  expect(sessionStorage.getItem("choice")).toBe('{"density":"compact"}');
  expect(localStorage.getItem("choice")).toBeNull();
  expect(choices().read()).toEqual({ density: "roomy" });
  expect(listener).not.toHaveBeenCalled();
  stop();
});
