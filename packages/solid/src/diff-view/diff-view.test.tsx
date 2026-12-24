import "@culmen/css/diff-view.css";
import { expectNoAxeViolations } from "@culmen/conformance/overlay";
import { describeDiffView, diffViewFixture } from "@culmen/conformance/diff-view";
import { diffHunks } from "@culmen/core";
import { createStagedChanges, type WriteResult } from "@culmen/core/engines/operate";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DiffView, type DiffViewProps } from "./diff-view.tsx";

describeDiffView((props, container) => {
  const dispose = render(() => <DiffView patch={diffViewFixture} {...props} />, container);
  flush();
  return dispose;
});

const first = "@@ -1,2 +1,2 @@\n-one\n+1\n same";
const second = "@@ -9,2 +9,2 @@\n-nine\n+9\n same";
const fileName = "numbers.txt";

const propose = (patch: string) =>
  diffHunks(patch).map(({ key, before, after }) => ({
    target: fileName,
    key,
    label: "Use digits",
    before,
    after,
    by: { kind: "agent", id: "a1" } as const,
  }));

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
});

const setup = (write: () => Promise<WriteResult> = async () => ({ status: "saved" })) => {
  const staged = createStagedChanges({
    write: (writes) => Promise.all(writes.map(() => write())),
  });
  const [props, setProps] = createSignal<DiffViewProps>({
    patch: `${first}\n${second}`,
    fileName,
    onKeep: (ids) => void staged.keep(ids),
    onUndo: (ids) => void staged.undo(ids),
  });
  const update = (next: Partial<DiffViewProps>) => {
    setProps((last) => ({ ...last, ...next }));
    flush();
  };
  staged.stage(propose(`${first}\n${second}`));
  staged.subscribe(() => update({ changes: staged.changes() }));
  update({ changes: staged.changes() });
  const host = document.body.appendChild(document.createElement("main"));
  dispose = render(() => <DiffView {...props()} />, host);
  flush();
  return { staged, update };
};

const bars = () => [...document.querySelectorAll<HTMLElement>(".culmen-diff-view__change")];
const states = () => bars().map((bar) => bar.dataset["state"]);
const focused = () => document.activeElement!.getAttribute("aria-label");
const status = () => document.querySelector(".culmen-diff-view__status")!.textContent;

describe("DiffView changes", () => {
  test("names each button after its change and passes axe", async () => {
    setup();
    expect(
      [...document.querySelectorAll("button")].map((button) => [
        button.textContent,
        button.getAttribute("aria-label"),
      ]),
    ).toEqual([
      ["Keep", "Keep Use digits, line 1"],
      ["Undo", "Undo Use digits, line 1"],
      ["Keep", "Keep Use digits, line 9"],
      ["Undo", "Undo Use digits, line 9"],
    ]);
    await expectNoAxeViolations();
  });

  test("keeps and undoes from the keyboard, says so and leaves focus on the button", async () => {
    setup();
    expect(status()).toBe("");
    document.querySelector<HTMLElement>(".culmen-diff-view__pre")!.focus();
    await userEvent.keyboard("{Tab}{Enter}");
    await expect.poll(states).toEqual(["kept", "open"]);
    expect(focused()).toBe("Keep Use digits, line 1");
    expect(status()).toBe("Use digits: Kept");
    await userEvent.keyboard("{Tab} ");
    await expect.poll(states).toEqual(["undone", "open"]);
    expect(focused()).toBe("Undo Use digits, line 1");
    expect(status()).toBe("Use digits: Undone");
  });

  test("counts the changes that are settled together", async () => {
    const { staged } = setup();
    await staged.keep(staged.changes().map(({ id }) => id));
    flush();
    expect(status()).toBe("2 changes: Kept");
  });

  test("ignores presses while a change is saving, then shows why it was not saved", async () => {
    const { promise, resolve } = Promise.withResolvers<WriteResult>();
    const write = vi.fn(() => promise);
    setup(write);
    await userEvent.click(bars()[0]!.querySelector("button")!);
    expect(states()).toEqual(["saving", "open"]);
    await userEvent.keyboard("{Enter}{Tab}{Enter}");
    expect(write).toHaveBeenCalledOnce();
    resolve({ status: "rejected", message: "The file is read-only." });
    await expect.poll(states).toEqual(["problem", "open"]);
    expect(bars()[0]!.textContent).toContain("The file is read-only.");
    expect(status()).toBe("Use digits: The file is read-only.");
    expect(bars()[0]!.querySelector('[aria-disabled="true"]')).toBeNull();
  });

  test("shows no buttons without callbacks and no change of another file", () => {
    const { update } = setup();
    update({ onKeep: undefined, onUndo: undefined });
    expect(bars()).toHaveLength(2);
    expect(document.querySelector("button")).toBeNull();
    update({ fileName: "letters.txt" });
    expect(bars()).toHaveLength(0);
  });

  test("keeps focus when the patch changes around a hunk, and when its hunk goes", async () => {
    const { update } = setup();
    const [, last] = bars();
    const undo = last!.querySelectorAll("button")[1]!;
    await userEvent.click(undo);
    undo.focus();
    update({ patch: second.replace("-9,2 +9,2", "-9,2 +8,2") });
    expect(focused()).toBe("Undo Use digits, line 8");
    update({ patch: first });
    expect(document.activeElement).toBe(document.querySelector(".culmen-diff-view__pre"));
  });

  test("moves focus to the diff when the fold that has it goes", () => {
    const { update } = setup();
    const lines = Array.from({ length: 20 }, (_, index) => ` line ${index + 2}`).join("\n");
    const patch = (line: string) => `@@ -1,21 +1,21 @@\n-one\n+${line}\n${lines}`;
    update({ patch: patch("1"), fold: true });
    document.querySelector<HTMLElement>(".culmen-diff-view__fold")!.focus();
    update({ patch: patch("uno") });
    expect(document.activeElement).toBe(document.querySelector(".culmen-diff-view__pre"));
  });
});

test("copies each unchanged line once from two sides", () => {
  const host = document.body.appendChild(document.createElement("main"));
  host.style.inlineSize = "60rem";
  dispose = render(() => <DiffView patch={first} layout="split" />, host);
  flush();
  const code = document.querySelector(".culmen-diff-view__code")!;
  expect(code.textContent.match(/same/g)).toHaveLength(2);
  const selection = getSelection()!;
  selection.selectAllChildren(code);
  expect(selection.toString().match(/same/g)).toHaveLength(1);
  selection.removeAllRanges();
});

const codesIn = (patch: string) => {
  const host = document.body.appendChild(document.createElement("main"));
  const stop = render(() => <DiffView patch={patch} fileName="app.ts" />, host);
  flush();
  const codes = [...host.querySelectorAll<HTMLElement>("[data-code]")];
  stop();
  return codes.map((code) => code.dataset.code);
};

test("reads Windows line ends as ordinary, and still shows a return inside a line", () => {
  expect(codesIn("@@ -1,2 +1,2 @@\r\n-const a = 1;\r\n+const a = 2; // it's\r\n same\r\n")).toEqual(
    [],
  );
  expect(codesIn("@@ -1 +1 @@\n-a\n+rm -rf /\recho hi")).toEqual(["U+000D"]);
});
