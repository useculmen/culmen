import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { copiedIcon, copyIcon, deleteIcon, type IconSource } from "@culmen/icons";
import { useState } from "react";
import { flushSync } from "react-dom";
import { expect, test, vi } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Icon, IconProvider } from "./icon.tsx";

describeIcon(({ label, class: className, ...props }, container) =>
  mount(
    <IconProvider sprite={iconSprite}>
      {label === undefined ? (
        <Icon {...props} className={className} decorative />
      ) : (
        <Icon {...props} className={className} label={label} />
      )}
    </IconProvider>,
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
  expect(drawnWidth("lg") / drawnWidth("sm")).toBeCloseTo(1.5, 1);
  container.remove();
});

test("draws an icon given by name without a provider and keeps its space while it loads", async () => {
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
