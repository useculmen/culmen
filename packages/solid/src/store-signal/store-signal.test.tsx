import { createRoot, flush } from "solid-js";
import { createStagedChanges } from "@culmen/core/engines/operate";
import { expect, test, vi } from "vitest";
import { createStoreSignal } from "./store-signal.ts";

const proposal = {
  target: "order-1",
  key: "status",
  label: "Status",
  before: "Open",
  after: "Paid",
  by: { kind: "agent", id: "planner" },
} as const;

test("follows a store, also a change made before it could listen, until its owner goes", () => {
  const staged = createStagedChanges({ write: () => Promise.resolve([]) });
  const read = vi.fn(() => staged.changes().length);
  const { count, dispose } = createRoot((disposeRoot) => {
    const signal = createStoreSignal(staged.subscribe, read);
    staged.stage([proposal]);
    return { count: signal, dispose: disposeRoot };
  });
  flush();
  expect(count()).toBe(1);
  staged.stage([{ ...proposal, target: "order-2" }]);
  flush();
  expect(count()).toBe(2);
  dispose();
  read.mockClear();
  staged.stage([{ ...proposal, target: "order-3" }]);
  expect(read).not.toHaveBeenCalled();
});
