import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/copy-button";
import { propCases, sharedAnnouncer, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface CopyButtonContract extends SpecProps<typeof spec> {
  value: string;
  label?: string;
  children?: string;
  class?: string;
  onCopied?: (value: string) => void;
}

export type Render = (props: CopyButtonContract, container: HTMLElement) => () => void;

export const renderCopyButtonMarkup: Render = (given, container) => {
  const { value: _, label, children, onCopied: __, ...props } = given;
  const dispose = renderMarkup(spec)(props, container);
  const button = container.querySelector(".culmen-copy-button")!;
  const icon = button.querySelector("svg")!;
  if (props.size) icon.setAttribute("data-size", props.size);
  if (children === undefined) button.setAttribute("aria-label", label ?? "Copy");
  else {
    button.classList.remove("culmen-icon-button");
    button.removeAttribute("aria-label");
    if (label) button.setAttribute("aria-label", label);
    icon.classList.add("culmen-button__icon");
    icon.setAttribute("data-size", "md");
    button.prepend(icon);
    button.querySelector(".culmen-button__label")!.textContent = children;
  }
  return dispose;
};

const heard = () =>
  sharedAnnouncer()
    .history()
    .map(({ text, priority }) => `${priority}: ${text}`);

const clipboard = () => vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();

const slowClipboard = () => {
  const writes: (() => void)[] = [];
  vi.spyOn(navigator.clipboard, "writeText").mockImplementation(
    () => new Promise<void>((resolve) => writes.push(resolve)),
  );
  return () => writes.shift()?.();
};

export function describeCopyButton(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<CopyButtonContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText = "padding: 1rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(element);
    const dispose = render({ value: "sk-4f9a", ...overrides }, element);
    let isGone = false;
    const unmount = () => {
      if (!isGone) dispose();
      isGone = true;
    };
    disposers.push(unmount);
    return { button: element.querySelector<HTMLButtonElement>(".culmen-copy-button")!, unmount };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const cases: Partial<CopyButtonContract>[] = [
    {},
    { label: "Copy API key" },
    { children: "Copy key" },
    { children: "Copy", label: "Copy API key" },
    ...propCases(spec),
  ];
  const named = cases.map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("CopyButton in %s mode", (mode) => {
    test.each(named)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("CopyButton spec conformance", () => {
    test.each(named)("renders the markup in the spec with %s", (_, props) => {
      const { button } = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderCopyButtonMarkup({ value: "sk-4f9a", ...props }, expected));
      expect(structure(button)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().button);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { button } = mount({ class: "app-copy" });
      expect(button.classList.contains("culmen-copy-button")).toBe(true);
      expect(button.classList.contains("app-copy")).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = mount({ size: "sm" }).button.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("CopyButton behavior", () => {
    test("copies the value, turns to a check, says so and tells the app", async () => {
      const write = clipboard();
      const onCopied = vi.fn();
      const { button } = mount({ onCopied });
      await userEvent.click(button);
      await vi.waitFor(() => expect(drawnIcon(button)).toBe("copied"));
      expect(write).toHaveBeenCalledWith("sk-4f9a");
      expect(onCopied).toHaveBeenCalledExactlyOnceWith("sk-4f9a");
      expect(button.getAttribute("aria-label")).toBe("Copy");
      await vi.waitFor(() => expect(heard()).toEqual(["next: Copied"]), { timeout: 5000 });
    });

    test.each(["refuses the write", "has no clipboard"])(
      "says Not copied when the browser %s",
      async (refusal) => {
        const onCopied = vi.fn();
        if (refusal === "has no clipboard")
          vi.spyOn(navigator, "clipboard", "get").mockReturnValue(undefined as never);
        else
          vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
            new DOMException("denied", "NotAllowedError"),
          );
        const { button } = mount({ onCopied, children: "Copy key" });
        await userEvent.click(button);
        await vi.waitFor(() => expect(drawnIcon(button)).toBe("error"));
        await vi.waitFor(() => expect(heard()).toEqual(["now: Not copied"]), { timeout: 5000 });
        expect(button.textContent).toBe("Copy key");
        expect(onCopied).not.toHaveBeenCalled();
      },
    );

    test("goes back after two seconds, counted from the last press", async () => {
      clipboard();
      const { button } = mount();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      button.click();
      await vi.advanceTimersByTimeAsync(1500);
      button.click();
      await vi.advanceTimersByTimeAsync(1500);
      expect(drawnIcon(button)).toBe("copied");
      await vi.advanceTimersByTimeAsync(600);
      vi.useRealTimers();
      await expect.poll(() => drawnIcon(button)).toBe("copy");
    });

    test("leaves no timer behind when it leaves the page, also during a write", async () => {
      const finish = slowClipboard();
      const onCopied = vi.fn();
      const first = mount({ onCopied });
      const second = mount();
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      second.button.click();
      finish();
      await vi.advanceTimersByTimeAsync(0);
      const shown = vi.getTimerCount();
      second.unmount();
      expect(vi.getTimerCount()).toBeLessThan(shown);
      first.button.click();
      first.unmount();
      const before = vi.getTimerCount();
      finish();
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(before);
      expect(onCopied).toHaveBeenCalledOnce();
    });

    test("never sends the form it stands in", async () => {
      clipboard();
      const { button } = mount();
      const submit = vi.fn((event: Event) => event.preventDefault());
      const form = document.createElement("form");
      const host = button.parentElement!;
      host.replaceWith(form);
      form.append(host);
      form.addEventListener("submit", submit);
      await userEvent.click(button);
      expect(button.type).toBe("button");
      expect(submit).not.toHaveBeenCalled();
    });
  });
}
