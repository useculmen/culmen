import { page, userEvent } from "vitest/browser";
import { describe } from "./find.ts";

export type Hands = "keyboard" | "pointer";

const composites =
  '[role="grid"], [role="treegrid"], [role="tree"], [role="listbox"], [role="menu"], [role="menubar"], [role="tablist"], [role="toolbar"], [role="radiogroup"], table';

const nextFrame = () => new Promise(requestAnimationFrame);

export const focused = (): HTMLElement => {
  const element = (document.activeElement as HTMLElement | null) ?? document.body;
  const active = element.getAttribute("aria-activedescendant");
  return (active && document.getElementById(active)) || element;
};

const centerOf = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

export const isOff = (element: Element) =>
  element.matches(':disabled, [aria-disabled="true"]') ||
  element.closest("fieldset:disabled") !== null;

const labelsOf = (element: Element) => [
  ...((element as HTMLInputElement).labels ?? []),
  ...(element.closest("label") ? [element.closest("label")!] : []),
];

const checkPointer = (element: HTMLElement) => {
  const areas = [element, ...labelsOf(element)];
  const cover = (block: ScrollLogicalPosition) => {
    element.scrollIntoView({ block, inline: "nearest", behavior: "instant" });
    const tops = areas.map((area) => {
      const { x, y } = centerOf(area);
      return document.elementFromPoint(x, y);
    });
    return areas.some((area, at) => area.contains(tops[at]!)) ? undefined : (tops[0] ?? "nothing");
  };
  const top = cover("nearest") && cover("center");
  if (top)
    throw new Error(
      `A pointer cannot press ${describe(element)}: ${typeof top === "string" ? top : `<${top.localName} class="${top.className}">`} is there instead.`,
    );
};

const holdsText = 'input:not([type="radio"], [type="checkbox"]), select, textarea';

const startFor = (target: HTMLElement) => {
  const from = focused();
  if (document.activeElement?.ariaExpanded === "true") return from;
  for (let root = target.parentElement; root; root = root.parentElement) {
    const isComposite = root.matches(composites);
    if (isComposite && root.contains(from)) return from;
    const stops = [...root.querySelectorAll<HTMLElement>("*")].filter(
      (stop) => stop.tabIndex >= 0 && stop !== target,
    );
    const start = stops.find((stop) => stop === from) ?? stops[0];
    if (start) return isComposite || !start.matches(holdsText) ? start : undefined;
    if (isComposite) return undefined;
  }
  return undefined;
};

const arrows = (from: Element, to: Element) => {
  const a = centerOf(from);
  const b = centerOf(to);
  const across = b.x > a.x ? "{ArrowRight}" : "{ArrowLeft}";
  const down = b.y >= a.y ? "{ArrowDown}" : "{ArrowUp}";
  const isRow = Math.abs(b.y - a.y) < 2;
  return isRow ? [across, down] : [down, across];
};

const walkTo = async (target: HTMLElement) => {
  const lost = `The keyboard does not reach ${describe(target)}. It is not a Tab stop, and the arrow keys`;
  const start = startFor(target);
  if (!start) throw new Error(`${lost} do not lead to it.`);
  if (start !== focused()) start.focus();
  const tried = new Set<string>();
  const seen = new Map<Element, number>();
  for (let steps = 0; steps < 500 && focused() !== target; steps += 1) {
    const from = focused();
    if (!seen.has(from)) seen.set(from, seen.size);
    const key = arrows(from, target).find((arrow) => !tried.has(`${seen.get(from)} ${arrow}`));
    if (!key) break;
    tried.add(`${seen.get(from)} ${key}`);
    await userEvent.keyboard(key);
    await nextFrame();
  }
  if (focused() !== target) throw new Error(`${lost} end at ${describe(focused())}.`);
};

const isGroupedRadio = (element: Element): element is HTMLInputElement =>
  element instanceof HTMLInputElement && element.type === "radio" && element.name !== "";

const reachRadio = async (radio: HTMLInputElement) => {
  const checked = document.querySelector<HTMLInputElement>(
    `input[type="radio"][name="${CSS.escape(radio.name)}"]:checked`,
  );
  if (!checked) radio.focus();
  else if (checked !== radio) {
    checked.focus();
    await walkTo(radio);
  }
};

export const reach = async (element: HTMLElement) => {
  if (isOff(element)) throw new Error(`${describe(element)} is turned off.`);
  if (isGroupedRadio(element)) await reachRadio(element);
  else if (element.tabIndex >= 0) element.focus();
  if (focused() !== element) await walkTo(element);
  await nextFrame();
  await nextFrame();
  if (focused() !== element)
    throw new Error(`The focus went from ${describe(element)} to ${describe(focused())}.`);
  checkPointer(element);
};

const cellOf = (element: HTMLElement) =>
  element.matches("a") && element.tabIndex < 0
    ? element.closest<HTMLElement>('[role="gridcell"]')
    : null;

const takesSpace =
  '[type="checkbox"], [type="radio"], [role="checkbox"], [role="switch"], [role="radio"]';

export const readyToPress = async (element: HTMLElement, hands: Hands) => {
  if (hands === "pointer") {
    checkPointer(element);
    return () => userEvent.click(page.elementLocator(element));
  }
  const target = cellOf(element) ?? element;
  await reach(target);
  if (target !== element) checkPointer(element);
  return () => userEvent.keyboard(target.matches(takesSpace) ? " " : "{Enter}");
};

const written = (text: string) => text.replaceAll(/[{[]/g, "$&$&");

export const writeOver = async (text: string) => {
  await userEvent.keyboard("{ControlOrMeta>}a{/ControlOrMeta}");
  const lines = text.split("\n").map(written);
  await userEvent.keyboard(text ? lines.join("{Shift>}{Enter}{/Shift}") : "{Backspace}");
};
