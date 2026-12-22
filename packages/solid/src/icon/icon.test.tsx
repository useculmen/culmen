import "@culmen/css/icon.css";
import { describeIcon, iconSprite } from "@culmen/conformance/icon";
import { render } from "@solidjs/web";
import { copiedIcon, copyIcon, deleteIcon, type IconSource } from "@culmen/icons";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vitest";
import { commands } from "vitest/browser";
import { Icon, IconProvider } from "./icon.tsx";

describeIcon(({ label, ...props }, container) => {
  const dispose = render(
    () => (
      <IconProvider sprite={iconSprite}>
        {label === undefined ? <Icon {...props} decorative /> : <Icon {...props} label={label} />}
      </IconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

test("warns once in development when no IconProvider is present", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <>
        <Icon icon="close" decorative />
        <Icon icon="check" decorative />
      </>
    ),
    container,
  );
  flush();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]![0]).toContain("IconProvider");
  dispose();
  warn.mockRestore();
});

test("does not warn under a provider with a reactive sprite URL", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const [url, setUrl] = createSignal("");
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <IconProvider sprite={url()}>
        <Icon icon="close" decorative />
      </IconProvider>
    ),
    container,
  );
  flush();
  setUrl(iconSprite);
  flush();
  expect(warn).not.toHaveBeenCalled();
  expect(container.querySelector("use")!.getAttribute("href")).toBe(`${iconSprite}#close`);
  dispose();
  warn.mockRestore();
});

test("draws an imported icon without a provider", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <Icon icon={deleteIcon} label="Delete" />, container);
  flush();
  expect(warn).not.toHaveBeenCalled();
  expect(container.querySelector("use")).toBeNull();
  expect(container.querySelector("path")!.getBoundingClientRect().width).toBeGreaterThan(0);
  dispose();
  container.remove();
  warn.mockRestore();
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
  setIcon("close");
  flush();
  expect(container.querySelector("use")!.dataset["enter"]).toBe("grow");
  dispose();
  container.remove();
});
