import "@culmen/css/coachmark.css";
import { render } from "@solidjs/web";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Coachmark } from "./coachmark.tsx";

vi.mock(import("./coachmark-card.tsx"), async () => {
  throw new Error("offline");
});

test("stays closed when its card fails to load, and can be pressed again", async () => {
  const opened = vi.fn();
  onTestFinished(
    render(
      () => (
        <Coachmark title="Export" description="Send a report." onOpenChange={opened}>
          <button type="button">Export</button>
        </Coachmark>
      ),
      document.body,
    ),
  );
  const dot = page.getByRole("button", { name: "New: Export" });
  for (const count of [1, 2]) {
    await userEvent.click(dot);
    expect(opened.mock.calls.map(([open]) => open)).toEqual(Array(count).fill(true));
    await expect.element(dot).toHaveAttribute("aria-expanded", "false");
  }
  expect(document.querySelector("[data-seen]")).toBe(null);
});
