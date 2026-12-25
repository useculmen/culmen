import "@culmen/css/icon.css";
import { describeIcon } from "@culmen/conformance/icon";
import { copiedIcon, copyIcon, deleteIcon, fileTypeIcon, type IconSource } from "@culmen/icons";
import { useState } from "react";
import { flushSync } from "react-dom";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Icon } from "./icon.tsx";

describeIcon(({ label, class: className, ...props }, container) =>
  mount(
    label === undefined ? (
      <Icon {...props} className={className} decorative />
    ) : (
      <Icon {...props} className={className} label={label} />
    ),
    container,
  ),
);

test("draws an imported icon", () => {
  const error = vi.spyOn(console, "error");
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Icon icon={deleteIcon} label="Delete" />, container);
  expect(container.querySelector("path")!.getBoundingClientRect().width).toBeGreaterThan(0);
  expect(container.querySelector<SVGElement>("[style]")?.style.transformOrigin).toBeTruthy();
  expect(error).not.toHaveBeenCalled();
  dispose();
  container.remove();
  error.mockRestore();
});

test("scales an imported icon with its size", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const drawnWidth = (size: "sm" | "lg") => {
    const dispose = mount(<Icon icon={deleteIcon} size={size} decorative />, container);
    const { width } = container.querySelector("g")!.getBoundingClientRect();
    dispose();
    return width;
  };
  expect(drawnWidth("lg") / drawnWidth("sm")).toBeCloseTo(1.5, 0);
  container.remove();
});

test("keeps the shapes two icons share and brings in the others", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  let change!: (icon: IconSource) => void;
  function Changing() {
    const [icon, setIcon] = useState<IconSource>(copyIcon);
    change = setIcon;
    return <Icon icon={icon} decorative />;
  }
  const dispose = mount(<Changing />, container);
  const drawn = () => [...container.querySelectorAll("path")];
  const before = drawn();
  expect(container.querySelector("[data-enter]")).toBeNull();
  flushSync(() => change(copiedIcon));
  const kept = drawn().filter((path) => before.includes(path));
  expect(kept).toHaveLength(1);
  expect(kept[0]!.dataset["enter"]).toBeUndefined();
  expect(getComputedStyle(drawn().at(-1)!).animationName).toBe("culmen-icon-draw");
  await expect.poll(() => container.querySelector("[data-enter]")).toBeNull();
  dispose();
  container.remove();
});

test("draws a file's type in its own color, or in one the app sets", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith<IconSource>(
    "close",
    (icon) => <Icon icon={icon} label="Dockerfile" />,
    container,
  );
  await expect.poll(() => container.querySelector("path")).not.toBeNull();
  set(fileTypeIcon("app/Dockerfile", "filled"));
  await expect.poll(() => container.querySelectorAll("path").length).toBe(2);
  const page = () => getComputedStyle(container.querySelector("path")!).fill;
  const own = page();
  container.style.setProperty("--culmen-icon-file", "currentColor");
  expect(page()).not.toBe(own);
  expect(page()).toBe(getComputedStyle(container).color);
  dispose();
  container.remove();
});
