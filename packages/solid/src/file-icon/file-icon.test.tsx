import "@culmen/css/file-icon.css";
import { describeFileIcon, fileIconSprite } from "@culmen/conformance/file-icon";
import { flush } from "solid-js";
import { expect, test, vi } from "vitest";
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

test("warns once in development when no FileIconProvider is present", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const container = document.createElement("div");
  const dispose = render(
    () => (
      <>
        <FileIcon name="a.ts" decorative />
        <FileIcon name="b.ts" decorative />
      </>
    ),
    container,
  );
  flush();
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]![0]).toContain("FileIconProvider");
  dispose();
  warn.mockRestore();
});
