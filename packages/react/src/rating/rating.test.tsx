import "@culmen/css/rating.css";
import { describeRating } from "@culmen/conformance/rating";
import { act, createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Rating } from "./rating.tsx";
import type { RatingProps } from "./types.ts";

describeRating(({ class: className, ...props }, container) =>
  mount(<Rating {...props} className={className} />, container),
);

let form: HTMLFormElement;

beforeEach(() => {
  form = document.body.appendChild(document.createElement("form"));
  return () => form.remove();
});

const show = (first: Partial<RatingProps>) => {
  const { dispose, set } = mountWith(
    first,
    (given) => <Rating label="Food" name="food" {...given} />,
    form,
  );
  onTestFinished(dispose);
  return set;
};
const score = () => form.querySelector("[role=img]")!.ariaLabel;
const food = () => new FormData(form).get("food");
const star = (value: number) => form.querySelector<HTMLInputElement>(`[value="${value}"]`)!;

test("shows the score just given once it is read only, and still resets after", async () => {
  const set = show({ defaultValue: 2, readOnly: true });
  expect(score()).toContain("2");
  set({ defaultValue: 2, readOnly: false });
  await userEvent.click(star(4));
  set({ defaultValue: 2, readOnly: true });
  expect(score()).toContain("4");
  set({ defaultValue: 2, readOnly: false });
  expect(food()).toBe("4");
  form.reset();
  await expect.poll(food).toBe("2");
});

test("a reset while it is read only brings the default back", async () => {
  const set = show({ defaultValue: 2 });
  await userEvent.click(star(4));
  set({ defaultValue: 2, readOnly: true });
  form.reset();
  await expect.poll(score).toContain("2");
  set({ defaultValue: 2 });
  expect(food()).toBe("2");
});

test("stays cleared when it turns read only and back, and when stars are added", async () => {
  const set = show({ defaultValue: 2 });
  await userEvent.click(star(2));
  set({ defaultValue: 2, readOnly: true });
  expect(score()).toContain("0");
  set({ defaultValue: 2 });
  expect(food()).toBe(null);
  set({ defaultValue: 2, max: 7 });
  expect(food()).toBe(null);
});

test("keeps a cleared score that the app takes, and goes back when it refuses", async () => {
  const seen: unknown[] = [];
  let isRefused = true;
  show({
    defaultValue: 3,
    onValueChange: (value, details) => {
      seen.push([value, details.reason, details.source]);
      if (isRefused) details.cancel();
    },
  });
  await userEvent.click(star(3));
  expect(food()).toBe("3");
  isRefused = false;
  await userEvent.click(star(3));
  expect(food()).toBe(null);
  expect(seen).toEqual([
    [null, "clear-press", "mouse"],
    [null, "clear-press", "mouse"],
  ]);
});

test("follows the app that takes a score and clears it", async () => {
  const set = show({});
  const given = (value: number | null) => set({ value, onValueChange: given });
  given(null);
  await userEvent.click(star(4));
  expect(food()).toBe("4");
  await userEvent.click(star(4));
  expect(food()).toBe(null);
  await userEvent.click(star(4));
  expect(food()).toBe("4");
});

const rated = (readOnly: boolean) => <Rating label="Food" defaultValue={2} readOnly={readOnly} />;

test("keeps a star that a person picked before React hydrates", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  form.innerHTML = renderToString(rated(false));
  star(4).click();
  const root = await act(async () => hydrateRoot(form, rated(false)));
  expect(form.querySelector<HTMLInputElement>(":checked")!.value).toBe("4");
  await act(async () => root.render(rated(true)));
  expect(score()).toContain("4");
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

test("gives the element it shows to the caller's ref", () => {
  const ref = createRef<HTMLElement>();
  const set = show({ ref });
  expect(ref.current).toBe(form.querySelector("fieldset"));
  set({ ref, readOnly: true });
  expect(ref.current).toBe(form.querySelector("div.culmen-rating"));
});
