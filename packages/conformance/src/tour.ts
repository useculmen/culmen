import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tour";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, isOpen, settle, shape } from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";

interface TourChange {
  reason: string;
  cancel: () => void;
}

export interface TourContract {
  steps: { target?: string; title: string; description: string }[];
  class?: string;
  id?: string;
  "data-testid"?: string;
  onOpenChange?: (open: boolean, details: TourChange) => void;
  onStepChange?: (step: number, details: TourChange) => void;
}

export type Render = (props: TourContract, container: HTMLElement) => () => void;

const steps = [
  { target: "#search", title: "Search", description: "Find an issue by its title." },
  { target: "#create", title: "New issue", description: "Write down what went wrong." },
  {
    target: "#missing",
    title: "That is all",
    description: "Open the help menu to see this again.",
  },
];

export const renderTourMarkup: Render = (props, container) => {
  const { title, description } = props.steps[0]!;
  const dispose = renderMarkup(spec)(
    { title, description, ...(props.class === undefined ? {} : { class: props.class }) },
    container,
  );
  container.querySelector<HTMLElement>(".culmen-tour")!.showPopover();
  return dispose;
};

const card = () => document.querySelector<HTMLElement>(".culmen-tour");
const press = (name: string) => userEvent.click(page.getByRole("button", { name, exact: true }));
const heading = () => card()?.querySelector("h2")?.textContent;
const light = () => document.querySelector(".culmen-tour__spotlight")!.getBoundingClientRect();
const next = () => page.getByRole("button", { name: "Next" }).element();

const middleOffset = () => {
  const box = card()!.getBoundingClientRect();
  return Math.abs((box.top + box.bottom - innerHeight) / 2);
};

const distance = (selector: string) => {
  const box = document.querySelector(selector)!.getBoundingClientRect();
  return Math.abs(light().top + 4 - box.top) + Math.abs(light().height - 8 - box.height);
};

export function describeTour(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 640));

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const mount = async (props: Partial<TourContract> = {}) => {
    const app = document.createElement("main");
    app.innerHTML =
      '<h1>Issues</h1><button id="search" style="color: canvastext; background: canvas">Find</button><div style="block-size: 90rem"></div><button id="create" style="color: canvastext; background: canvas">Create</button>';
    const host = document.createElement("div");
    document.body.append(app, host);
    scrollTo(0, 0);
    document.querySelector<HTMLElement>("#search")!.focus();
    disposers.push(render({ steps, ...props }, host));
    await expect.poll(() => isOpen(card())).toBe(true);
    return app;
  };

  describe("Tour", () => {
    test.each(["light", "dark"])("passes axe in %s mode, named by its step", async (mode) => {
      document.body.dataset.mode = mode;
      await settle();
      await mount({ class: "app-tour" });
      if (scripted) await expect.poll(() => document.activeElement).toBe(next());
      await expectNoAxeViolations();
      expect(card()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(card()).toHaveAccessibleName("Search");
      expect(card()!.classList).toContain("app-tour");
      for (const name of spec.cssVars)
        expect(getComputedStyle(card()!).getPropertyValue(name)).not.toBe("");
    });

    test("renders the markup in the spec", async () => {
      await mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ title: "", description: "" }, expected));
      expect(shape(card()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    describe.runIf(scripted)("behavior", () => {
      test("forwards an id and data attributes to the card", async () => {
        await mount({ id: "app-tour", "data-testid": "part" });
        await expect.poll(() => card()?.id).toBe("app-tour");
        expect(card()!.dataset["testid"]).toBe("part");
      });

      test("walks each step by keyboard, lights its target and returns focus", async () => {
        const onOpenChange = vi.fn();
        const onStepChange = vi.fn();
        await mount({ onOpenChange, onStepChange });
        await expect.poll(() => document.activeElement).toBe(next());
        expect(distance("#search")).toBeLessThan(1);
        await userEvent.keyboard("{Enter}");
        expect(heading()).toBe("New issue");
        await expect
          .poll(() => document.querySelector("#create")!.getBoundingClientRect().bottom)
          .toBeLessThanOrEqual(innerHeight);
        await expect.poll(() => distance("#create")).toBeLessThan(1);
        await expect
          .poll(() => {
            const target = document.querySelector("#create")!.getBoundingClientRect();
            const box = card()!.getBoundingClientRect();
            return Math.min(Math.abs(box.top - target.bottom), Math.abs(target.top - box.bottom));
          })
          .toBeLessThan(16);
        await userEvent.keyboard("{Enter}");
        await expect.poll(middleOffset).toBeLessThan(2);
        expect(page.getByText("3 of 3").query()).not.toBe(null);
        expect(page.getByRole("button", { name: "Skip" }).query()).toBe(null);
        await userEvent.keyboard("{Enter}");
        await expect.poll(() => isOpen(card())).toBe(false);
        expect(document.activeElement).toBe(document.querySelector("#search"));
        expect(document.querySelector(".culmen-tour__spotlight")).toBe(null);
        expect(onStepChange.mock.calls.map(([step]) => step)).toEqual([1, 2]);
        expect(onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])).toEqual([
          [false, "done-press"],
        ]);
      });

      test("goes back with focus kept, and leaves the page usable", async () => {
        const app = await mount();
        const pressed = vi.fn();
        app.querySelector("#search")!.addEventListener("click", pressed);
        await userEvent.click(app.querySelector("#search")!);
        expect(pressed).toHaveBeenCalledOnce();
        expect(isOpen(card())).toBe(true);
        await press("Next");
        await expect.poll(() => distance("#create")).toBeLessThan(1);
        const create = app.querySelector("#create")!;
        await expect
          .poll(() => create.getBoundingClientRect().bottom)
          .toBeLessThanOrEqual(innerHeight);
        await press("Back");
        expect(heading()).toBe("Search");
        expect(card()!.contains(document.activeElement)).toBe(true);
      });

      test("a held Enter goes on by one step", async () => {
        await mount();
        await expect.poll(() => document.activeElement).toBe(next());
        await userEvent.keyboard("{Enter>4/}");
        expect(heading()).toBe("New issue");
      });

      test("stays on its step and stays open when the app refuses", async () => {
        const refuse = vi.fn((_: unknown, { cancel }: TourChange) => cancel());
        await mount({ onOpenChange: refuse, onStepChange: refuse });
        await press("Next");
        await press("Skip");
        expect(refuse).toHaveBeenCalledTimes(2);
        expect(heading()).toBe("Search");
        expect(document.querySelector(".culmen-tour__spotlight")).not.toBe(null);
      });

      test("follows a target that appears late, and rests in the middle when it goes", async () => {
        const late = { target: "#late", title: "Filters", description: "Narrow the list." };
        const app = await mount({ steps: [late] });
        await expect.poll(middleOffset).toBeLessThan(2);
        const target = document.createElement("button");
        target.id = "late";
        target.textContent = "Filter";
        app.prepend(target);
        await expect.poll(() => distance("#late")).toBeLessThan(1);
        target.remove();
        await expect.poll(middleOffset).toBeLessThan(2);
        expect(light().width).toBe(0);
      });

      test.each(["display: none", "visibility: hidden"])(
        "shows its card in the middle while its target has %s",
        async (hidden) => {
          const app = await mount();
          const target = app.querySelector<HTMLElement>("#search")!;
          await expect.poll(() => distance("#search")).toBeLessThan(1);
          target.style.cssText = hidden;
          await expect.poll(middleOffset).toBeLessThan(2);
          expect(light().width).toBe(0);
          target.style.cssText = "";
          await expect.poll(() => distance("#search")).toBeLessThan(1);
        },
      );

      test("moves to the middle once its target has faded out", async () => {
        const app = await mount();
        const target = app.querySelector<HTMLElement>("#search")!;
        await expect.poll(() => distance("#search")).toBeLessThan(1);
        target.style.transition = "visibility 200ms";
        target.getBoundingClientRect();
        target.style.visibility = "hidden";
        await expect.poll(middleOffset).toBeLessThan(2);
        expect(light().width).toBe(0);
      });

      test("moves to the middle when a lower window hides its target", async () => {
        const app = await mount();
        const rule = document.createElement("style");
        rule.textContent = "@media (height < 38rem) { #search { visibility: hidden } }";
        app.append(rule);
        await expect.poll(() => distance("#search")).toBeLessThan(1);
        await page.viewport(1280, 600);
        await expect.poll(() => light().width).toBe(0);
        await expect.poll(middleOffset).toBeLessThan(2);
        await page.viewport(1280, 640);
        await expect.poll(() => distance("#search")).toBeLessThan(1);
      });

      test.each([
        ["Escape", "escape-key", () => userEvent.keyboard("{Escape}")],
        ["Skip", "skip-press", () => press("Skip")],
      ] as const)("ends on %s", async (_, reason, end) => {
        const onOpenChange = vi.fn();
        await mount({ onOpenChange });
        await expect.poll(() => card()!.contains(document.activeElement)).toBe(true);
        await end();
        await expect.poll(() => isOpen(card())).toBe(false);
        expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.reason])).toEqual([
          [false, reason],
        ]);
      });
    });
  });
}
