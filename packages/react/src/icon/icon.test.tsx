import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { deleteIcon } from "@culmen/icons";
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

test("warns once in development when an icon given by name has no IconProvider", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const container = document.createElement("div");
  const dispose = mount(
    <>
      <Icon icon={deleteIcon} decorative />
      <Icon icon="close" decorative />
      <Icon icon="check" decorative />
    </>,
    container,
  );
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]![0]).toContain("IconProvider");
  dispose();
  warn.mockRestore();
});
