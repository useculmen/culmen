import "@culmen/css/file-changes.css";
import { describeFileChanges, fileChangesFixture } from "@culmen/conformance/file-changes";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { FileChanges } from "./file-changes.tsx";

describeFileChanges((props, container) => {
  const dispose = render(() => <FileChanges files={fileChangesFixture} {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

test("counts the files in its title and opens a file from its name when asked to", () => {
  const onSelect = vi.fn();
  dispose = render(
    () => <FileChanges files={fileChangesFixture} onSelect={onSelect} />,
    document.body,
  );
  flush();
  expect(document.querySelector(".culmen-file-changes__title")!.textContent).toBe(
    "3 files changed",
  );
  document.querySelectorAll<HTMLButtonElement>("button.culmen-file-changes__path")[1]!.click();
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(fileChangesFixture[1]);
});
