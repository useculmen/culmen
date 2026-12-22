import "@culmen/css/tags-input.css";
import { describeTagsInput } from "@culmen/conformance/tags-input";
import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { TagsInput } from "./tags-input.tsx";

describeTagsInput((props, container) => {
  const dispose = render(() => <TagsInput {...props} />, container);
  flush();
  return dispose;
});

test("keeps the typed text while the tags change, and drops it when removed", async () => {
  const [tags, setTags] = createSignal(["css", "a11y"]);
  const changes: string[][] = [];
  const [shown, setShown] = createSignal(true);
  onTestFinished(
    render(
      () => (
        <Show when={shown()}>
          <TagsInput label="Keywords" value={tags()} onValueChange={(next) => changes.push(next)} />
        </Show>
      ),
      document.body,
    ),
  );
  flush();
  const input = document.querySelector<HTMLInputElement>(".culmen-combobox__input")!;
  await userEvent.type(input, "for");
  setTags([]);
  flush();
  await userEvent.type(input, "ms");
  expect(input.value).toBe("forms");
  setShown(false);
  flush();
  expect(changes).toEqual([]);
});

test("submits with a form elsewhere, and keeps its tags when read only", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  form.id = "elsewhere";
  const dispose = render(
    () => (
      <TagsInput label="Tags" name="tags" form="elsewhere" defaultValue={["a", "b"]} readonly />
    ),
    document.body,
  );
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  flush();
  document.querySelector<HTMLInputElement>(".culmen-combobox__input")!.focus();
  await userEvent.keyboard("{Backspace}");
  expect(document.querySelector("button")!.disabled).toBe(true);
  expect(new FormData(form).getAll("tags")).toEqual(["a", "b"]);
});
