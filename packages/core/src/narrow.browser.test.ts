import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { watchNarrow } from "./narrow.ts";

const property = "--test-breakpoint";

afterEach(() => document.body.replaceChildren());

const watch = (breakpoint: string, style = "") => {
  const element = document.body.appendChild(document.createElement("div"));
  element.style.cssText = `inline-size: 400px; ${property}: ${breakpoint}; ${style}`;
  const heard: boolean[] = [];
  const stop = watchNarrow(element, property, (isNarrow) => {
    heard.push(isNarrow);
    element.style.blockSize = isNarrow ? "200px" : "100px";
  });
  onTestFinished(stop);
  return { element, heard, stop };
};

const frames = async () => {
  for (let count = 0; count < 4; count += 1)
    await new Promise((resolve) => requestAnimationFrame(resolve));
};

test("says at once whether the element is narrow, and then only when that changes", async () => {
  const failed = vi.fn();
  window.addEventListener("error", failed);
  onTestFinished(() => window.removeEventListener("error", failed));
  const { element, heard, stop } = watch("30rem");
  expect(heard).toEqual([true]);
  for (const width of [450, 480, 700, 479, 300]) {
    element.style.inlineSize = `${width}px`;
    await frames();
  }
  expect(heard).toEqual([true, false, true]);
  expect(failed).not.toHaveBeenCalled();
  stop();
  element.style.inlineSize = "700px";
  await frames();
  expect(heard).toHaveLength(3);
});

test("stays narrow when unfolding makes it narrow again at once, until it is much wider", async () => {
  const element = document.body.appendChild(document.createElement("div"));
  element.style.cssText = `inline-size: 400px; ${property}: 450px`;
  const heard: boolean[] = [];
  let resizes = true;
  onTestFinished(
    watchNarrow(element, property, (isNarrow) => {
      heard.push(isNarrow);
      if (resizes) element.style.inlineSize = isNarrow ? "500px" : "400px";
    }),
  );
  for (let count = 0; count < 4; count += 1) await frames();
  expect(heard).toEqual([true, false, true]);
  element.style.inlineSize = "532px";
  await frames();
  expect(heard).toHaveLength(3);
  resizes = false;
  element.style.inlineSize = "700px";
  await frames();
  expect(heard).toEqual([true, false, true, false]);
});

test("reads a breakpoint in px, em and rem", () => {
  expect(watch("401px").heard).toEqual([true]);
  expect(watch("400px").heard).toEqual([false]);
  expect(watch("21em", "font-size: 20px").heard).toEqual([true]);
  expect(watch("21rem", "font-size: 20px").heard).toEqual([false]);
});

test("is never narrow without a breakpoint", () => {
  expect(watch("none").heard).toEqual([false]);
});

test("waits for an element that is not shown", async () => {
  const { element, heard } = watch("30rem", "display: none");
  await frames();
  expect(heard).toEqual([]);
  element.style.display = "";
  await frames();
  expect(heard).toEqual([true]);
  element.style.inlineSize = "600px";
  await frames();
  element.style.display = "none";
  await frames();
  expect(heard).toEqual([true, false]);
});
