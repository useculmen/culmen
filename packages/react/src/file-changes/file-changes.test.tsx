import "@culmen/css/file-changes.css";
import { describeFileChanges, fileChangesFixture } from "@culmen/conformance/file-changes";
import type { FileChange } from "@culmen/core";
import { afterEach, expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { FileChanges } from "./file-changes.tsx";

describeFileChanges(({ class: className, ...props }, container) =>
  mount(<FileChanges files={fileChangesFixture} {...props} className={className} />, container),
);

let dispose = () => {};

afterEach(() => dispose());

test("counts the files in its title and opens a file from its name when asked to", () => {
  const onSelect = vi.fn();
  dispose = mount(<FileChanges files={fileChangesFixture} onSelect={onSelect} />, document.body);
  expect(document.querySelector(".culmen-file-changes__title")!.textContent).toBe(
    "3 files changed",
  );
  document.querySelectorAll<HTMLButtonElement>("button.culmen-file-changes__path")[1]!.click();
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(fileChangesFixture[1]);
});

test("draws only the file that changed, and opens the app's newest object", async () => {
  const onSelect = vi.fn();
  const changing = mountWith<readonly FileChange[]>(
    fileChangesFixture,
    (files) => <FileChanges files={files} onSelect={(file) => onSelect(file)} />,
    document.body,
  );
  dispose = changing.dispose;
  const changed: Node[] = [];
  const observer = new MutationObserver((records) =>
    changed.push(...records.map(({ target }) => target)),
  );
  observer.observe(document.querySelector("ul")!, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  const copy = fileChangesFixture.map((file) => ({ ...file }));
  changing.set(copy);
  await Promise.resolve();
  expect(changed).toEqual([]);
  document.querySelectorAll("button")[2]!.click();
  expect(onSelect.mock.calls[0]![0]).toBe(copy[2]);
  changing.set([{ ...copy[0]!, additions: 13 }, ...copy.slice(1)]);
  await Promise.resolve();
  observer.disconnect();
  expect(changed.map(({ textContent }) => textContent)).toEqual(["13"]);
});
