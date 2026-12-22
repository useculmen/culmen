import "@culmen/css/file-icon.css";
import { describeFileIcon, fileIconSprite } from "@culmen/conformance/file-icon";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { render } from "@solidjs/web";
import { FileIcon, FileIconProvider } from "./file-icon.tsx";

describeFileIcon(({ label, ...props }, container) => {
  const dispose = render(
    () => (
      <FileIconProvider sprite={fileIconSprite}>
        {label === undefined ? (
          <FileIcon {...props} decorative />
        ) : (
          <FileIcon {...props} label={label} />
        )}
      </FileIconProvider>
    ),
    container,
  );
  flush();
  return dispose;
});

test("draws the file type without a provider and keeps its space while it loads", async () => {
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <FileIcon name="Dockerfile" decorative />, container);
  flush();
  const icon = container.querySelector("svg")!;
  const { width, height } = icon.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  expect(icon.childElementCount).toBe(0);
  await expect.poll(() => icon.querySelectorAll("path").length).toBeGreaterThan(0);
  const drawn = icon.querySelector("path")!.getBoundingClientRect();
  expect(drawn.width).toBeGreaterThan(0);
  expect(drawn.right).toBeLessThanOrEqual(icon.getBoundingClientRect().right);
  expect(icon.getBoundingClientRect()).toMatchObject({ width, height });
  dispose();
  container.remove();
});
