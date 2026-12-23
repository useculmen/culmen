import "@culmen/css/icon.css";
import { copyIcon, type IconSource } from "@culmen/icons";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Icon } from "./icon.tsx";

test("draws an icon given by name and keeps its space while it loads", async () => {
  const [icon, setIcon] = createSignal<IconSource>("copy");
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <Icon icon={icon()} decorative />, container);
  flush();
  const root = container.querySelector("svg")!;
  const { width, height } = root.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  expect(root.childElementCount).toBe(0);
  await expect.poll(() => root.querySelectorAll("path").length).toBe(copyIcon.paths.length);
  expect(root.querySelector("[data-enter]")).toBeNull();
  expect(root.getBoundingClientRect()).toMatchObject({ width, height });
  const before = [...root.querySelectorAll("path")];
  setIcon("copied");
  flush();
  expect([...root.querySelectorAll("path")].filter((path) => before.includes(path))).toHaveLength(
    1,
  );
  dispose();
  container.remove();
});
