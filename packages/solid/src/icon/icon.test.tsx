import "@culmen/css/icon.css";
import { describeIcon } from "@culmen/conformance/icon";
import { render } from "@solidjs/web";
import { copiedIcon, copyIcon, deleteIcon, fileTypeIcon, type IconSource } from "@culmen/icons";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { commands } from "vitest/browser";
import { Icon } from "./icon.tsx";

describeIcon(({ label, ...props }, container) => {
  const dispose = render(
    () =>
      label === undefined ? <Icon {...props} decorative /> : <Icon {...props} label={label} />,
    container,
  );
  flush();
  return dispose;
});

test("draws a file's type in its own color, or in one the app sets", async () => {
  const [icon, setIcon] = createSignal<IconSource>("close");
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <Icon icon={icon()} label="Dockerfile" />, container);
  flush();
  await expect.poll(() => container.querySelector("path")).not.toBeNull();
  setIcon(fileTypeIcon("app/Dockerfile", "filled"));
  flush();
  await expect.poll(() => container.querySelectorAll("path").length).toBe(2);
  const page = () => getComputedStyle(container.querySelector("path")!).fill;
  const own = page();
  container.style.setProperty("--culmen-icon-file", "currentColor");
  expect(page()).not.toBe(own);
  expect(page()).toBe(getComputedStyle(container).color);
  dispose();
  container.remove();
});

test("draws an imported icon", () => {
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <Icon icon={deleteIcon} label="Delete" />, container);
  flush();
  expect(container.querySelector("use")).toBeNull();
  expect(container.querySelector("path")!.getBoundingClientRect().width).toBeGreaterThan(0);
  dispose();
  container.remove();
});

test("scales an imported icon to its size", () => {
  const container = document.createElement("div");
  container.style.fontSize = "12px";
  document.body.append(container);
  const dispose = render(() => <Icon icon={deleteIcon} size="sm" decorative />, container);
  flush();
  const box = container.querySelector("svg")!.getBoundingClientRect();
  const drawn = container.querySelector("g")!.getBoundingClientRect();
  expect(box.width).toBe(12);
  expect(drawn.left).toBeGreaterThanOrEqual(box.left);
  expect(drawn.right).toBeLessThanOrEqual(box.right);
  expect(drawn.bottom).toBeLessThanOrEqual(box.bottom);
  dispose();
  container.remove();
});

test("keeps the shapes two icons share and brings in the others", async () => {
  const [icon, setIcon] = createSignal<IconSource>(copyIcon);
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <Icon icon={icon()} decorative />, container);
  flush();
  const shared = copiedIcon.paths.find(({ d }) => copyIcon.paths.some((path) => path.d === d))!;
  const find = (d: string) =>
    [...container.querySelectorAll("path")].find((path) => path.getAttribute("d") === d)!;
  const kept = find(shared.d);
  expect(container.querySelector("[data-enter]")).toBeNull();
  setIcon(copiedIcon);
  flush();
  expect(find(shared.d)).toBe(kept);
  expect(kept.dataset["enter"]).toBeUndefined();
  const check = find(copiedIcon.paths.at(-1)!.d);
  expect(getComputedStyle(check).animationName).toBe("culmen-icon-draw");
  await commands.emulateReducedMotion(true);
  expect(getComputedStyle(check).animationName).toBe("none");
  await commands.emulateReducedMotion(false);
  await expect.poll(() => container.querySelector("[data-enter]")).toBeNull();
  dispose();
  container.remove();
});
