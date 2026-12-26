import type { ComponentSpec } from "@culmen/core";
import axe from "axe-core";
import { expect, onTestFinished, vi } from "vitest";
import { page } from "vitest/browser";

export interface Shape {
  tag: string;
  classes: string[];
  role: string | null;
  attributes: Record<string, string | null>;
  children: Shape[];
}

const block = (spec: ComponentSpec) =>
  `culmen-${spec.name.replaceAll(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase()}`;

const own = (element: Element, spec: ComponentSpec) =>
  [...element.classList]
    .filter((name) => name === block(spec) || name.startsWith(`${block(spec)}__`))
    .toSorted();

export const shape = (element: Element, spec: ComponentSpec, root = true): Shape => ({
  tag: element.localName,
  classes: own(element, spec),
  role: element.getAttribute("role"),
  attributes: Object.fromEntries(
    Object.values(spec.markup.attributes)
      .flat()
      .filter((target) => (typeof target === "string" ? root : element.matches(target.on)))
      .map((target) => (typeof target === "string" ? target : target.name))
      .map((name) => [name, element.getAttribute(name)]),
  ),
  children: parts(element, spec),
});

const parts = (element: Element, spec: ComponentSpec): Shape[] =>
  [...element.children].flatMap((child) =>
    own(child, spec).length > 0 ? [shape(child, spec, false)] : parts(child, spec),
  );

export const button = (text: string, attributes: Record<string, string> = {}) => {
  const element = document.createElement("button");
  element.className = "culmen-button";
  element.textContent = text;
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
};

export const isOpen = (element: Element | null) => element?.matches(":popover-open") ?? false;

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const finiteAnimations = () =>
  document
    .getAnimations()
    .filter(
      (animation) =>
        animation.playState === "running" &&
        animation.timeline === document.timeline &&
        animation.effect?.getComputedTiming().endTime !== Infinity,
    );

export const animationsDone = async () => {
  await frame();
  for (let pending = finiteAnimations(); pending.length > 0; pending = finiteAnimations()) {
    await Promise.allSettled(pending.map((animation) => animation.finished));
    await frame();
  }
};

export const expectNoAxeViolations = async () => {
  await animationsDone();
  const { violations } = await axe.run(document.body);
  expect(violations.map((violation) => violation.id)).toEqual([]);
};

export const settle = frame;

export const visibleIn = (part: Element, scroller: Element) => {
  const inner = part.getBoundingClientRect();
  const outer = scroller.getBoundingClientRect();
  return inner.top >= outer.top && inner.bottom <= outer.bottom;
};

export const tallContent = () => {
  const content = document.createElement("div");
  content.innerHTML =
    '<div style="block-size: 100rem"></div><input aria-label="Name" /><div style="block-size: 100rem"></div>';
  return content;
};

export const expectBodyScrolls = async (
  root: HTMLElement,
  body: HTMLElement,
  fixed: readonly Element[],
) => {
  const content = tallContent();
  body.append(content);
  const places = () => fixed.map((part) => part.getBoundingClientRect().top);
  const before = places();
  body.scrollTop = body.scrollHeight;
  expect(body.scrollTop).toBeGreaterThan(1000);
  expect(root.scrollHeight).toBeLessThanOrEqual(root.clientHeight);
  expect(places()).toEqual(before);
  for (const part of fixed) expect(visibleIn(part, root)).toBe(true);
  body.scrollTop = 0;
  const field = content.querySelector("input")!;
  field.focus();
  await expect.poll(() => visibleIn(field, body)).toBe(true);
};

export const scrollPast = (part: Element, scroller: HTMLElement, filler: HTMLElement) => {
  scroller.style.blockSize = "20rem";
  scroller.style.overflow = "auto";
  filler.style.minBlockSize = "100rem";
  scroller.scrollTop = 400;
  return visibleIn(part, scroller);
};

export const usePhone = async () => {
  const { matchMedia } = window;
  const spy = vi
    .spyOn(window, "matchMedia")
    .mockImplementation((query) =>
      matchMedia.call(window, query.replaceAll("(pointer: coarse)", "(min-width: 0px)")),
    );
  await page.viewport(390, 664);
  onTestFinished(async () => {
    spy.mockRestore();
    await page.viewport(1280, 800);
  });
};

export const expectSheet = async (sheet: () => HTMLElement | null, row: string) => {
  await expect.poll(() => sheet()?.dataset.presentation).toBe("sheet");
  await expect
    .poll(() => {
      const { left, bottom, width } = sheet()!.getBoundingClientRect();
      return [left, Math.round(bottom), width];
    })
    .toEqual([0, innerHeight, innerWidth]);
  expect(
    Math.round(sheet()!.querySelector(row)!.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(44);
  await expectNoAxeViolations();
};
