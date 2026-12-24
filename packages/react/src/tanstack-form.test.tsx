import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import "@culmen/css/checkbox.css";
import { checkedProps, fieldProps, formErrors } from "@culmen/core/adapters/tanstack-form";
import { useField, useForm, useStore } from "@tanstack/react-form";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { mount } from "./story-support/mount.tsx";
import { TextField } from "./text-field/text-field.tsx";

type SignUpValue = { email: string; terms: boolean };

const isEmail = ({ value }: { value: string }) =>
  value.includes("@") ? undefined : "Enter an email address.";

function SignUp({ onSubmit }: { onSubmit: (value: SignUpValue) => void }) {
  const form = useForm({
    defaultValues: { email: "", terms: false },
    onSubmit: ({ value }) => onSubmit(value),
  });
  const email = useField({ form, name: "email", validators: { onChange: isEmail } });
  const terms = useField({ form, name: "terms" });
  const errors = useStore(form.store, formErrors);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <ul>
        {errors.map(({ message }) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
      <TextField label="Email" {...fieldProps(email)} />
      <Checkbox {...checkedProps(terms)}>I accept the terms</Checkbox>
      <button type="submit">Create account</button>
    </form>
  );
}

const show = () => {
  const onSubmit = vi.fn();
  onTestFinished(mount(<SignUp onSubmit={onSubmit} />, document.body));
  return {
    onSubmit,
    email: document.querySelector<HTMLInputElement>('input[name="email"]')!,
    terms: document.querySelector<HTMLInputElement>('input[name="terms"]')!,
    submit: document.querySelector<HTMLButtonElement>('button[type="submit"]')!,
  };
};

test("waits for submit to show an error and clears it as soon as it is fixed", async () => {
  const { email, submit } = show();
  await userEvent.type(email, "ada");
  await userEvent.tab();
  expect(email).not.toHaveAttribute("aria-invalid");
  await userEvent.click(submit);
  await expect.poll(() => email.getAttribute("aria-invalid")).toBe("true");
  expect(document.querySelector(".culmen-field__error")!.textContent).toBe(
    "Enter an email address.",
  );
  await userEvent.type(email, "@example.com");
  await expect.poll(() => email.hasAttribute("aria-invalid")).toBe(false);
  expect(email.value).toBe("ada@example.com");
});

test("lists errors after a failed submit and submits the typed values once valid", async () => {
  const { email, terms, submit, onSubmit } = show();
  await userEvent.click(submit);
  await expect
    .poll(() => document.querySelector("li")?.textContent)
    .toBe("Enter an email address.");
  expect(onSubmit).not.toHaveBeenCalled();
  await userEvent.type(email, "ada@example.com");
  await userEvent.click(terms);
  await userEvent.click(submit);
  await expect
    .poll(() => onSubmit.mock.calls)
    .toEqual([[{ email: "ada@example.com", terms: true }]]);
  expect(document.querySelector("li")).toBe(null);
});
