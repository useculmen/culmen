import "@culmen/css/icon.css";
import { copyIcon } from "@culmen/icons";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Icon } from "./icon.tsx";

test("draws an icon given by name and keeps its space while it loads", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Icon icon="copy" decorative />, container);
  const root = container.querySelector("svg")!;
  const { width, height } = root.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  expect(root.childElementCount).toBe(0);
  await expect.poll(() => root.querySelectorAll("path").length).toBe(copyIcon.paths.length);
  expect(root.querySelector("[data-enter]")).toBeNull();
  expect(root.getBoundingClientRect()).toMatchObject({ width, height });
  dispose();
  container.remove();
});
