import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import "@culmen/css/checkbox.css";
import { checkedProps, fieldProps, formErrors } from "@culmen/core/adapters/tanstack-form";
import { render } from "@solidjs/web";
import { createSignal, flush, For } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { createField, createForm, useStore } from "./tanstack-form.ts";

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

function SignUp(props: { onSubmit: (value: { email: string; terms: boolean }) => void }) {
  const form = createForm(() => ({
    defaultValues: { email: "", terms: false },
    onSubmit: ({ value }) => props.onSubmit(value),
  }));
  const email = createField(() => ({
    form,
    name: "email",
    validators: {
      onChange: ({ value }) => (value.includes("@") ? undefined : "Enter an email address."),
    },
  }));
  const terms = createField(() => ({ form, name: "terms" }));
  const errors = useStore(form.store, formErrors);
  return (
    <form
      novalidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ul>
        <For each={errors()}>{(error) => <li>{error.message}</li>}</For>
      </ul>
      <TextField label="Email" {...fieldProps(email())} />
      <Checkbox {...checkedProps(terms())}>I accept the terms</Checkbox>
      <button type="submit">Create account</button>
    </form>
  );
}

const mount = () => {
  const onSubmit = vi.fn();
  dispose = render(() => <SignUp onSubmit={onSubmit} />, document.body);
  flush();
  return {
    onSubmit,
    email: document.querySelector<HTMLInputElement>('input[name="email"]')!,
    terms: document.querySelector<HTMLInputElement>('input[name="terms"]')!,
    submit: document.querySelector<HTMLButtonElement>('button[type="submit"]')!,
  };
};

test("waits for submit to show an error and clears it as soon as it is fixed", async () => {
  const { email, submit } = mount();
  await userEvent.type(email, "ada");
  await userEvent.tab();
  expect(email.hasAttribute("aria-invalid")).toBe(false);
  await userEvent.click(submit);
  await vi.waitFor(() => expect(email.getAttribute("aria-invalid")).toBe("true"));
  expect(document.querySelector(".culmen-field__error")!.textContent).toBe(
    "Enter an email address.",
  );
  await userEvent.type(email, "@example.com");
  await vi.waitFor(() => expect(email.hasAttribute("aria-invalid")).toBe(false));
  expect(email.value).toBe("ada@example.com");
});

test("lists errors after a failed submit and submits the typed values once valid", async () => {
  const { email, terms, submit, onSubmit } = mount();
  await userEvent.click(submit);
  await vi.waitFor(() =>
    expect(document.querySelector("li")?.textContent).toBe("Enter an email address."),
  );
  expect(onSubmit).not.toHaveBeenCalled();
  await userEvent.type(email, "ada@example.com");
  await userEvent.click(terms);
  await userEvent.click(submit);
  await vi.waitFor(() =>
    expect(onSubmit).toHaveBeenCalledWith({ email: "ada@example.com", terms: true }),
  );
  expect(document.querySelector("li")).toBe(null);
});

const fieldError = () => document.querySelector(".culmen-field__error")?.textContent;

const rejectWith = (message: string) => ({ onChange: () => message });

test("applies an option that changes after mount without an untracked read", async () => {
  const warn = vi.spyOn(console, "warn");
  const [validators, setValidators] = createSignal(rejectWith("Enter an email address."));
  function Email() {
    const form = createForm(() => ({ defaultValues: { email: "" } }));
    const email = createField(() => ({ form, name: "email", validators: validators() }));
    void form.handleSubmit();
    return <TextField label="Email" {...fieldProps(email())} />;
  }
  dispose = render(() => <Email />, document.body);
  flush();
  const input = document.querySelector<HTMLInputElement>('input[name="email"]')!;
  await userEvent.type(input, "a");
  await vi.waitFor(() => expect(fieldError()).toBe("Enter an email address."));
  setValidators(rejectWith("That is not an email address."));
  flush();
  await userEvent.type(input, "d");
  await vi.waitFor(() => expect(fieldError()).toBe("That is not an email address."));
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});
