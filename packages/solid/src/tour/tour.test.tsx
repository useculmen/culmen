import "@culmen/css/tour.css";
import { describeTour } from "@culmen/conformance/tour";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Tour } from "./tour.tsx";

describeTour((props, container) => {
  const dispose = render(() => <Tour defaultOpen {...props} />, container);
  flush();
  return dispose;
});

const steps = [
  { title: "One", description: "First" },
  { title: "Two", description: "Second" },
];

test("starts at the first step each time it opens, and stays shut without steps", async () => {
  const [open, setOpen] = createSignal(true);
  const [shown, setShown] = createSignal(steps);
  onTestFinished(
    render(() => <Tour steps={shown()} open={open()} onOpenChange={setOpen} />, document.body),
  );
  flush();
  await userEvent.click(page.getByRole("button", { name: "Next" }));
  await userEvent.click(page.getByRole("button", { name: "Done" }));
  await expect.poll(() => document.querySelector(".culmen-tour")).toBe(null);
  setOpen(true);
  flush();
  await expect.element(page.getByRole("dialog", { name: "One" })).toBeVisible();
  setShown([]);
  flush();
  await expect.poll(() => document.querySelector(".culmen-tour")).toBe(null);
});

const text = () => document.querySelector(".culmen-tour")?.textContent ?? "";

test("stays on its step and leaves the page where it is when the text changes", async () => {
  await page.viewport(1280, 800);
  const app = document.body.appendChild(document.createElement("main"));
  app.innerHTML = '<button id="top">Find</button><div style="block-size: 200rem"></div>';
  onTestFinished(() => app.remove());
  const [word, setWord] = createSignal("One");
  const dispose = render(
    () => (
      <Tour
        defaultOpen
        steps={[
          { title: word(), description: "First" },
          {
            target: () => app.querySelector("button"),
            title: `${word()} more`,
            description: "Second",
          },
        ]}
      />
    ),
    document.body,
  );
  onTestFinished(dispose);
  await expect.poll(text).toContain("First");
  await userEvent.click(page.getByRole("button", { name: "Next" }));
  expect(text()).toContain("Second");
  scrollTo(0, 1500);
  setWord("Two");
  flush();
  expect(text()).toContain("Two more");
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(scrollY).toBe(1500);
  scrollTo(0, 0);
});
