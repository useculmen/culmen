import "@culmen/css/field.css";
import "@culmen/css/text-area.css";
import { describeTextArea } from "@culmen/conformance/text-area";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { TextArea } from "./text-area.tsx";

describeTextArea((props, container) => {
  const dispose = render(() => <TextArea {...props} />, container);
  flush();
  return dispose;
});

test("shows a controlled value and its count again after its form is reset", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(() => <TextArea label="Notes" value="abc" characterLimit={5} />, form);
  flush();
  form.reset();
  await expect.poll(() => form.querySelector("textarea")!.value).toBe("abc");
  expect(form.textContent).toContain("2 characters left");
  dispose();
  form.remove();
});

test("counts what the field holds when the app stops controlling it, and ignores a limit that is no number", () => {
  const [value, setValue] = createSignal<string | undefined>("abc");
  const [limit, setLimit] = createSignal(5);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <TextArea label="Notes" value={value()!} characterLimit={limit()} />,
    host,
  );
  flush();
  const area = host.querySelector("textarea")!;
  area.value = "abcd";
  area.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  setValue(undefined);
  flush();
  expect(area.value).toBe("");
  expect(host.textContent).toContain("5 characters left");
  setLimit(Number.NaN);
  flush();
  expect(host.textContent).not.toContain("characters left");
  dispose();
  host.remove();
});
