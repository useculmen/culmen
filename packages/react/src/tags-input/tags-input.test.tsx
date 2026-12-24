import "@culmen/css/tags-input.css";
import { describeTagsInput } from "@culmen/conformance/tags-input";
import { Activity, createRef, Profiler, StrictMode, useState } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TagsInput } from "./tags-input.tsx";
import type { TagsInputProps } from "./types.ts";

describeTagsInput(({ class: className, ...props }, container) =>
  mount(<TagsInput {...props} className={className} />, container),
);

const input = () => document.querySelector<HTMLInputElement>(".culmen-combobox__input")!;
const tags = () =>
  [...document.querySelectorAll(".culmen-combobox__chip-label")].map((tag) => tag.textContent);
const status = () => document.querySelector("[role=status]")!.textContent;

const show = (first: Partial<TagsInputProps> | null, tag = "main") => {
  const host = document.body.appendChild(document.createElement(tag));
  const { dispose, set } = mountWith(
    first,
    (props) => props && <TagsInput label="Keywords" {...props} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return set;
};

const write = (text: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), text);
};

test("keeps the typed text while the tags change, and drops it when removed", async () => {
  const changes: string[][] = [];
  const onValueChange = (next: string[]) => changes.push(next);
  const set = show({ value: ["css", "a11y"], onValueChange });
  await userEvent.type(input(), "for");
  set({ value: [], onValueChange });
  await userEvent.type(input(), "ms");
  expect(input().value).toBe("forms");
  set(null);
  expect(changes).toEqual([]);
});

test("submits with a form elsewhere, and keeps its tags when read only", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  onTestFinished(() => form.remove());
  form.id = "elsewhere";
  show({ name: "tags", form: "elsewhere", defaultValue: ["a", "b"], readOnly: true });
  input().focus();
  await userEvent.keyboard("{Backspace}");
  expect(document.querySelector("button")!.disabled).toBe(true);
  expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
});

test("waits for an input method to finish a word", () => {
  show({});
  input().focus();
  write("東京,");
  input().dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  const enter = { key: "Enter", bubbles: true, cancelable: true };
  const composed = new KeyboardEvent("keydown", { ...enter, isComposing: true });
  input().dispatchEvent(composed);
  const late = new KeyboardEvent("keydown", { ...enter, keyCode: 229 });
  input().dispatchEvent(late);
  expect([composed.defaultPrevented, late.defaultPrevented]).toEqual([false, false]);
  expect(tags()).toEqual([]);
  expect(input().value).toBe("東京,");
});

test("adds what a script writes into the field", async () => {
  show({ defaultValue: ["css"] });
  input().value = "forms";
  input().dispatchEvent(new Event("change", { bubbles: true }));
  await expect.poll(tags).toEqual(["css", "forms"]);
  expect(input().value).toBe("");
});

function Held() {
  const [value, setValue] = useState<readonly string[]>(["css", "a11y", "forms"]);
  return <TagsInput label="Keywords" value={value} onValueChange={setValue} />;
}

const focused = () => document.activeElement!.getAttribute("aria-label");

test("moves focus to the next tag, then to the field, as an app takes each removal", async () => {
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <StrictMode>
      <Held />
    </StrictMode>,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  await userEvent.click(document.querySelectorAll("button")[1]!);
  expect(focused()).toBe("Remove forms");
  await userEvent.keyboard("{Backspace}");
  expect(document.activeElement).toBe(input());
  await userEvent.keyboard("{ArrowLeft}");
  expect(focused()).toBe("Remove css");
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(input());
});

test("a reset clears the text and the news, and brings the first tags back", async () => {
  show({ name: "tag", defaultValue: ["css"] }, "form");
  const form = document.querySelector("form")!;
  await userEvent.type(input(), "forms,rest");
  expect(status()).toBe("Added forms");
  form.reset();
  await expect.poll(tags).toEqual(["css"]);
  expect([input().value, status()]).toEqual(["", ""]);
  expect(new FormData(form).getAll("tag")).toEqual(["css"]);
});

test("shows a tag that the app gives twice, and keeps its default for undefined props", () => {
  const ref = createRef<HTMLInputElement>();
  const missing = { autoComplete: undefined, size: undefined } as unknown as TagsInputProps;
  show({ value: ["a", "a", "b"], ref, ...missing });
  expect(tags()).toEqual(["a", "a", "b"]);
  expect(ref.current).toBe(input());
  expect(input().autocomplete).toBe("off");
  expect(document.querySelector(".culmen-tags-input")!.getAttribute("data-size")).toBe("md");
});

test("does not draw while a person types, and keeps the tags beside a removed one", async () => {
  let draws = 0;
  const host = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <Profiler id="tags" onRender={() => (draws += 1)}>
      <TagsInput label="Keywords" defaultValue={["css", "a11y", "forms"]} />
    </Profiler>,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  draws = 0;
  await userEvent.type(input(), "tokens");
  expect(draws).toBe(0);
  const last = document.querySelectorAll("button")[2];
  await userEvent.keyboard("{Enter}");
  await userEvent.click(document.querySelectorAll("button")[0]!);
  expect(document.querySelectorAll("button")[1]).toBe(last);
});

const failures = () => {
  const failed = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener("error", failed);
  onTestFinished(() => window.removeEventListener("error", failed));
  return failed;
};

test("lets the app take the field away with its last tag", async () => {
  const failed = failures();
  const set = show({
    value: ["css"],
    onValueChange: (value) => set(value.length === 0 ? null : { value }),
  });
  await userEvent.click(document.querySelector(".culmen-combobox__chip-remove")!);
  expect(input()).toBeNull();
  expect(failed).not.toHaveBeenCalled();
});

test("keeps its text while an Activity hides it", async () => {
  const failed = failures();
  const host = document.body.appendChild(document.createElement("main"));
  const { dispose, set } = mountWith<"visible" | "hidden">(
    "visible",
    (mode) => (
      <Activity mode={mode}>
        <TagsInput label="Keywords" />
      </Activity>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  await userEvent.type(input(), "css");
  set("hidden");
  await new Promise(requestAnimationFrame);
  set("visible");
  expect(input().value).toBe("css");
  expect(failed).not.toHaveBeenCalled();
});

test("keeps both tags that a script writes one after the other", () => {
  show({});
  for (const text of ["css", "a11y"]) {
    write(text);
    input().dispatchEvent(new Event("change", { bubbles: true }));
  }
  expect(tags()).toEqual(["css", "a11y"]);
});
