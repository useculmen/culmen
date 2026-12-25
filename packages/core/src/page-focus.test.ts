import { afterEach, beforeEach, expect, test, vi } from "vitest";

const opened = "https://app.example/#/login";
const focus = vi.fn();

const header = () =>
  ({ querySelector: () => ({ hasAttribute: () => true, focus }) }) as unknown as ParentNode;

const newDocument = async (address: string) => {
  vi.resetModules();
  const { arriveAtPage } = await import("./page-focus.ts");
  vi.stubGlobal("document", { activeElement: null });
  vi.stubGlobal("location", { href: address });
  return (shown = header()) => {
    const leave = arriveAtPage(shown, { moveFocus: true, isFromServer: false });
    return { shown, leave };
  };
};

beforeEach(() => {
  vi.useFakeTimers();
  focus.mockClear();
  vi.spyOn(performance, "getEntriesByType").mockReturnValue([
    { name: opened } as unknown as PerformanceEntry,
  ]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("leaves focus alone on the page the browser opened", async () => {
  const arrive = await newDocument(opened);
  const { shown } = arrive();
  vi.runAllTimers();
  arrive(shown);
  vi.runAllTimers();
  expect(focus).not.toHaveBeenCalled();
});

test("moves focus on the second page when the first had no header", async () => {
  const arrive = await newDocument("https://app.example/#/invoices");
  arrive();
  vi.runAllTimers();
  expect(focus).toHaveBeenCalledOnce();
});

test("reads the address after a router that writes it last", async () => {
  const arrive = await newDocument(opened);
  arrive();
  location.href = "https://app.example/#/invoices";
  vi.runAllTimers();
  expect(focus).toHaveBeenCalledOnce();
});

test("does nothing for a header that left before its turn", async () => {
  const arrive = await newDocument("https://app.example/#/invoices");
  arrive().leave();
  vi.runAllTimers();
  expect(focus).not.toHaveBeenCalled();
});
