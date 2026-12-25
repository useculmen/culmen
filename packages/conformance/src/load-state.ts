import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/load-state";
import { loadView, type LoadStatus, loaderDelay, sharedAnnouncer } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface LoadStateContract {
  status: LoadStatus;
  empty: boolean;
  filtered?: boolean;
  label: string;
  emptyState?: string;
  onRetry?: () => void;
  onClear?: () => void;
  loadedAt?: Date;
  headingLevel?: 2 | 3;
  class?: string;
  children: string;
}

export type Render = (
  props: LoadStateContract,
  container: HTMLElement,
) => { set: (next: Partial<LoadStateContract>) => void; dispose: () => void };

export const renderLoadStateMarkup: Render = (props, container) => {
  const { label, class: className, children } = props;
  const view = loadView(props);
  const dispose = renderMarkup(spec)(
    { children, ...(className && { class: className }) },
    container,
  );
  const root = container.querySelector<HTMLElement>(".culmen-load-state")!;
  const part = (name: string) => root.querySelector<HTMLElement>(`.culmen-load-state__${name}`);
  root.setAttribute("aria-label", label);
  root.dataset["view"] = view;
  if (view === "placeholder") root.setAttribute("aria-busy", "true");
  const keep = {
    stale: view === "stale",
    placeholder: view === "placeholder",
    failed: view === "failed",
    "no-match": view === "no-match",
    content: view === "content" || view === "updating" || view === "stale",
    updating: false,
  };
  for (const [name, isKept] of Object.entries(keep)) if (!isKept) part(name)!.remove();
  if (view === "empty") root.append(props.emptyState ?? "");
  const write = (selector: string, text: string) => {
    const element = root.querySelector(selector);
    if (element) element.textContent = text;
  };
  write(".culmen-alert__title", `${label} may be out of date`);
  write(".culmen-empty__title:not(.culmen-load-state__no-match *)", `${label} did not load`);
  write(".culmen-spinner__label", `Loading ${label}`);
  root.querySelector(".culmen-alert__description")?.remove();
  if (!props.onRetry)
    root.querySelector(".culmen-alert__actions, .culmen-load-state__failed > div")?.remove();
  if (!props.onClear) root.querySelector(".culmen-load-state__no-match > div")?.remove();
  return { set: () => {}, dispose };
};

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);

const speech = { timeout: 5000 };

const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

const views: [string, Partial<LoadStateContract>][] = [
  ["placeholder", { status: "running", empty: true }],
  ["updating", { status: "running", empty: false }],
  ["failed", { status: "failed", empty: true, filtered: true }],
  ["stale", { status: "failed", empty: false }],
  ["empty", { status: "done", empty: true, emptyState: "No projects yet" }],
  ["no-match", { status: "done", empty: true, filtered: true }],
  ["content", { status: "done", empty: false }],
];

export function describeLoadState(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<LoadStateContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(element);
    const { set, dispose } = render(
      { status: "done", empty: false, label: "Projects", children: "Atlas", ...overrides },
      element,
    );
    disposers.push(dispose);
    const root = element.querySelector<HTMLElement>(".culmen-load-state")!;
    const part = (name: string) => root.querySelector<HTMLElement>(`.culmen-load-state__${name}`);
    const button = () => root.querySelector("button");
    return { root, set, part, button };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  });

  const named = [
    ...views,
    ...views.map(
      ([name, props]) =>
        [`${name} with actions`, { ...props, onRetry: () => {}, onClear: () => {} }] as const,
    ),
  ];

  describe.each(["light", "dark"])("LoadState in %s mode", (mode) => {
    test.each(named)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("LoadState spec conformance", () => {
    test.each(named)("renders the markup in the spec for %s", (_, props) => {
      const { root } = mount(props);
      const expected = document.createElement("div");
      disposers.push(
        renderLoadStateMarkup(
          { status: "done", empty: false, label: "Projects", children: "Atlas", ...props },
          expected,
        ).dispose,
      );
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-projects" });
      expect(root.classList.contains("culmen-load-state")).toBe(true);
      expect(root.classList.contains("app-projects")).toBe(true);
    });
  });

  describe.runIf(scripted)("LoadState behavior", () => {
    test("shows and says no loader for a load that ends within 300 ms", async () => {
      const { root, set } = mount({ status: "running", empty: true });
      const spinner = root.querySelector(".culmen-spinner")!;
      expect(getComputedStyle(spinner).opacity).toBe("0");
      expect(root.getAttribute("aria-busy")).toBe("true");
      set({ status: "done", empty: false });
      await pause(loaderDelay + 200);
      expect(root.querySelector(".culmen-spinner")).toBeNull();
      expect(root.hasAttribute("aria-busy")).toBe(false);
      expect(heard()).toEqual([]);
    });

    test("says Updating only when an update lasts, and never aloud", async () => {
      const { root, set, part } = mount({ status: "running" });
      expect(part("updating")).toBeNull();
      set({ status: "done" });
      await pause(loaderDelay + 100);
      expect(part("updating")).toBeNull();
      set({ status: "running" });
      expect(part("updating")).toBeNull();
      await vi.waitFor(() => expect(part("updating")?.textContent).toBe("Updating"));
      expect(root.hasAttribute("aria-busy")).toBe(false);
      set({ status: "done" });
      expect(part("updating")).toBeNull();
      set({ status: "running" });
      expect(part("updating")).toBeNull();
      expect(heard()).toEqual([]);
    });

    test("keeps the content mounted while it updates and goes out of date", () => {
      const { root, set, part } = mount();
      const warn = vi.spyOn(console, "warn");
      const content = part("content")!;
      const text = content.firstChild;
      for (const next of [
        { status: "running" },
        { status: "failed" },
        { status: "running" },
        { status: "done" },
      ] as const) {
        set(next);
        expect(part("content")).toBe(content);
        expect(content.firstChild).toBe(text);
        expect(root.contains(content)).toBe(true);
      }
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    test.each([
      ["failed", true],
      ["stale", false],
    ])("tries again from the %s view and keeps focus on the region", async (_, empty) => {
      const onRetry = vi.fn();
      const { root, set, button } = mount({ status: "failed", empty, onRetry });
      await userEvent.click(button()!);
      expect(onRetry).toHaveBeenCalledOnce();
      expect(document.activeElement).toBe(root);
      set({ status: "running" });
      expect(button()).toBeNull();
      expect(document.activeElement).toBe(root);
      set({ status: "done", empty: false });
      expect(document.activeElement).toBe(root);
    });

    test("clears the filters and keeps focus on the region", async () => {
      const onClear = vi.fn();
      const { root, set, button } = mount({ empty: true, filtered: true, onClear });
      button()!.focus();
      await userEvent.keyboard("{Enter}");
      expect(onClear).toHaveBeenCalledOnce();
      set({ filtered: false, empty: false });
      expect(document.activeElement).toBe(root);
    });

    test("offers no button that the app does not handle", () => {
      for (const [, props] of views) expect(mount(props).button()).toBeNull();
    });

    test("says a failure at once, and again when the next try fails", async () => {
      const { set } = mount({ status: "failed", empty: true });
      await vi.waitFor(() => expect(heard()).toEqual(["now: Projects did not load"]), speech);
      set({ status: "running" });
      set({ status: "failed" });
      await vi.waitFor(
        () => expect(heard()).toEqual(["now: Projects did not load", "now: Projects did not load"]),
        speech,
      );
    });

    test("says that the content is out of date when there is time", async () => {
      const { set } = mount();
      set({ status: "failed" });
      await vi.waitFor(
        () => expect(heard()).toEqual(["whenever: Projects may be out of date"]),
        speech,
      );
    });

    test("says that nothing matches, and nothing for no items at all", async () => {
      const { set } = mount({ empty: true, emptyState: "No projects yet" });
      await pause(200);
      expect(heard()).toEqual([]);
      set({ filtered: true });
      await vi.waitFor(() => expect(heard()).toEqual(["whenever: Nothing matches"]), speech);
    });

    test("says when the content was last loaded", () => {
      const { root, set } = mount({ status: "failed", loadedAt: new Date(2020, 0, 2, 14, 5) });
      const description = () => root.querySelector(".culmen-alert__description")?.textContent;
      expect(description()).toMatch(/^Last loaded Jan 2, 2020.*2:05/);
      const today = new Date();
      today.setHours(14, 5);
      set({ loadedAt: today });
      expect(description()).toMatch(/^Last loaded 2:05/);
      set({ loadedAt: new Date(Number.NaN) });
      expect(description()).toBeUndefined();
    });

    test("titles its built-in messages at the level the outline needs", () => {
      const { root } = mount({ status: "failed", empty: true, headingLevel: 2 });
      expect(root.querySelector(".culmen-empty__title")!.localName).toBe("h2");
    });
  });
}
