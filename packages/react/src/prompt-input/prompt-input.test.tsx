import "@culmen/css/prompt-input.css";
import { describePromptInput } from "@culmen/conformance/prompt-input";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { PromptInput } from "./prompt-input.tsx";
import type { PromptInputProps } from "./types.ts";

describePromptInput(({ class: className, ...props }, container) =>
  mount(<PromptInput {...props} className={className} />, container),
);

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
});

const show = (props: Omit<PromptInputProps, "aria-label">) => {
  dispose = mount(<PromptInput aria-label="Prompt" {...props} />, document.body);
  return {
    field: document.querySelector<HTMLTextAreaElement>(".culmen-prompt-input__field")!,
    select: document.querySelector<HTMLSelectElement>(".culmen-prompt-input__model")!,
  };
};

const reset = async (form: HTMLFormElement) => {
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 10));
};

test("hands the field its ref", () => {
  const ref = { current: null as HTMLTextAreaElement | null };
  const { field } = show({ ref, onSubmit: () => {} });
  expect(ref.current).toBe(field);
});

test("sends the text it shows after its form is reset", async () => {
  const onSubmit = vi.fn();
  const { field } = show({ defaultValue: "Hello", onSubmit });
  await userEvent.type(field, " again");
  await reset(field.form!);
  await userEvent.type(field, "{Enter}");
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Hello", []);
});

test("a refused model goes back to the one shown after a reset", async () => {
  let refuse = false;
  const { select } = show({
    models: [
      { value: "fast", label: "Fast" },
      { value: "deep", label: "Deep" },
      { value: "long", label: "Long" },
    ],
    onModelChange: (_model, details) => {
      if (refuse) details.cancel();
    },
  });
  await userEvent.selectOptions(select, "deep");
  await reset(select.form!);
  expect(select.value).toBe("fast");
  refuse = true;
  await userEvent.selectOptions(select, "long");
  expect(select.value).toBe("fast");
});

test("leaves the list alone while a person composes text with an input method", async () => {
  const { field } = show({
    mentions: [
      { value: "ada", label: "Ada" },
      { value: "alan", label: "Alan" },
    ],
  });
  await userEvent.type(field, "@a");
  await expect.poll(() => document.querySelectorAll("[role=option]").length).toBe(2);
  const event = new KeyboardEvent("keydown", {
    key: "Enter",
    isComposing: true,
    bubbles: true,
    cancelable: true,
  });
  field.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  expect(field.value).toBe("@a");
});
