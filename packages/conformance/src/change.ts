import { changeAs, changedBy, type ChangeDetails } from "@culmen/core";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface ChangeCase {
  name: string;
  reason: string;
  source: ChangeDetails["source"];
  render: (
    onChange: (value: unknown, details: ChangeDetails) => void,
    container: HTMLElement,
  ) => () => void;
  act: (container: HTMLElement) => Promise<void>;
  shown: (container: HTMLElement) => unknown;
  press?: (container: HTMLElement) => HTMLElement;
}

const find = <E extends HTMLElement>(container: HTMLElement, selector: string) =>
  container.querySelector<E>(selector)!;

const last = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll<HTMLElement>(selector)].at(-1)!;

export const pressTargets = {
  input: (container: HTMLElement) => last(container, "input"),
  summary: (container: HTMLElement) => last(container, "summary"),
  button: (container: HTMLElement) => last(container, "button"),
};

export const changeActions = {
  type: (container: HTMLElement) =>
    userEvent.type(find(container, "input, textarea, [contenteditable]"), "1"),
  toggle: (container: HTMLElement) => userEvent.click(find(container, "input")),
  pickLastRadio: (container: HTMLElement) =>
    userEvent.click([...container.querySelectorAll("input")].at(-1)!),
  pickLast: async (container: HTMLElement) => {
    find(container, "select").focus();
    await userEvent.keyboard("{End}");
  },
  pickNext: async (container: HTMLElement) => {
    find(container, '[role="combobox"]').focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();
    await userEvent.keyboard("{ArrowDown}{Enter}");
  },
  arrowUp: async (container: HTMLElement) => {
    find(container, "input").focus();
    await userEvent.keyboard("{ArrowUp}");
  },
  disclose: (container: HTMLElement) => userEvent.click(find(container, "summary")),
  pressLastButton: (container: HTMLElement) =>
    userEvent.click([...container.querySelectorAll("button")].at(-1)!),
};

export const shownState = {
  value: (container: HTMLElement) =>
    find<HTMLInputElement>(container, "input, textarea, select").value,
  checked: (container: HTMLElement) =>
    [...container.querySelectorAll("input")].map((input) => input.checked),
  open: (container: HTMLElement) => find<HTMLDetailsElement>(container, "details").open,
  text: (container: HTMLElement) => {
    const read = container.cloneNode(true) as HTMLElement;
    for (const hint of read.querySelectorAll(".culmen-tooltip")) hint.remove();
    return read.textContent;
  },
};

export function describeChanges(cases: readonly ChangeCase[]) {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
  });

  const mount = (entry: ChangeCase, refuse: boolean) => {
    const seen: ChangeDetails[] = [];
    const container = document.body.appendChild(document.createElement("main"));
    dispose = entry.render((_value, details) => {
      seen.push(details);
      if (refuse) details.cancel();
    }, container);
    return { container, seen };
  };

  describe.each(cases)("$name changes", (entry) => {
    test("say why they happened and who made them", async () => {
      const { container, seen } = mount(entry, false);
      const before = entry.shown(container);
      await entry.act(container);
      await expect.poll(() => seen.length).toBe(1);
      expect(seen[0]).toMatchObject({ reason: entry.reason, source: entry.source });
      await expect.poll(() => entry.shown(container)).not.toEqual(before);
    });

    test("leave the control as it was when they are refused, every time", async () => {
      const { container, seen } = mount(entry, true);
      const before = entry.shown(container);
      await entry.act(container);
      await expect.poll(() => seen.length).toBe(1);
      await expect.poll(() => entry.shown(container)).toEqual(before);
      await entry.act(container);
      await expect.poll(() => seen.length).toBe(2);
      await expect.poll(() => entry.shown(container)).toEqual(before);
    });

    test.runIf(entry.press)("count as the agent's when an agent makes them", async () => {
      const { container, seen } = mount(entry, false);
      await userEvent.keyboard("{Shift}");
      changeAs({ source: "agent", agentId: "a1" }, () => entry.press!(container).click());
      await expect.poll(() => seen.length).toBe(1);
      expect(seen[0]).toMatchObject({ reason: entry.reason, source: "agent", agentId: "a1" });
      expect(changedBy(seen[0]!)).toBe("agent");
    });
  });
}

export function describeTextRefusal(
  name: string,
  render: (
    onChange: (value: unknown, details: ChangeDetails) => void,
    container: HTMLElement,
  ) => () => void,
) {
  test(`${name} keeps the caret in place when a character is refused`, async () => {
    const container = document.body.appendChild(document.createElement("main"));
    const dispose = render((value, details) => {
      if (/[^0-9]/.test(String(value))) details.cancel();
    }, container);
    try {
      const control = container.querySelector<HTMLInputElement>("input, textarea")!;
      control.focus();
      control.setSelectionRange(2, 2);
      await userEvent.keyboard("a9");
      expect(control.value).toBe("12934");
    } finally {
      dispose();
      container.remove();
    }
  });
}
