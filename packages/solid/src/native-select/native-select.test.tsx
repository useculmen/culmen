import "@culmen/css/field.css";
import "@culmen/css/native-select.css";
import { describeNativeSelect, nativeSelectItems } from "@culmen/conformance/native-select";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vitest";
import { NativeSelect } from "./native-select.tsx";

describeNativeSelect((props, container) => {
  const dispose = render(() => <NativeSelect {...props} items={nativeSelectItems} />, container);
  flush();
  return dispose;
});

const keepsFirst = (name: string, view: () => { ui: () => JSX.Element; change: () => void }) =>
  test(`keeps an option chosen without a value ${name}`, () => {
    const form = document.body.appendChild(document.createElement("form"));
    const { ui, change } = view();
    const dispose = render(ui, form);
    flush();
    change();
    flush();
    expect(new FormData(form).get("role")).toBe("viewer");
    dispose();
    form.remove();
  });

keepsFirst("when another prop changes", () => {
  const [invalid, setInvalid] = createSignal(false);
  return {
    ui: () => (
      <NativeSelect label="Role" name="role" items={nativeSelectItems} invalid={invalid()} />
    ),
    change: () => setInvalid(true),
  };
});

keepsFirst("when it appears later", () => {
  const [shown, setShown] = createSignal(false);
  return {
    ui: () => (
      <Show when={shown()}>
        <NativeSelect label="Role" name="role" items={nativeSelectItems} />
      </Show>
    ),
    change: () => setShown(true),
  };
});
