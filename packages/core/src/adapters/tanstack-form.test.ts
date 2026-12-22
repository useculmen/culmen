import { FieldApi, FormApi } from "@tanstack/form-core";
import { expect, test, vi } from "vitest";
import { checkedProps, fieldProps, formErrors } from "./tanstack-form.ts";

const signUp = (onSubmit = vi.fn()) => {
  const form = new FormApi({
    defaultValues: { email: "", terms: false },
    validators: {
      onSubmit: ({ value }) => (value.terms ? undefined : "Accept the terms to continue."),
    },
    onSubmit: ({ value }) => onSubmit(value),
  });
  form.mount();
  const email = new FieldApi({
    form,
    name: "email",
    validators: {
      onChange: ({ value }) =>
        value.includes("@") ? undefined : { message: "Enter an email address." },
    },
  });
  email.mount();
  const terms = new FieldApi({ form, name: "terms" });
  terms.mount();
  return { form, email, terms, onSubmit };
};

test("maps a form-core field to the props of a Culmen field", async () => {
  const { form, email } = signUp();
  expect(fieldProps(email)).toMatchObject({ name: "email", value: "", invalid: false });
  expect("error" in fieldProps(email)).toBe(false);

  fieldProps(email).onValueChange("ada");
  expect(fieldProps(email)).toMatchObject({ value: "ada", invalid: false });

  await form.handleSubmit();
  expect(fieldProps(email)).toMatchObject({
    value: "ada",
    invalid: true,
    error: "Enter an email address.",
  });

  fieldProps(email).onValueChange("ada@example.com");
  expect(fieldProps(email)).toMatchObject({ value: "ada@example.com", invalid: false });

  fieldProps(email).onBlur();
  expect(email.state.meta.isBlurred).toBe(true);
});

test("shows an error once the person leaves the field when asked to", () => {
  const { email } = signUp();
  const props = () => fieldProps(email, { showErrors: "blur" });
  props().onValueChange("ada");
  expect(props().invalid).toBe(false);
  props().onBlur();
  expect(props().error).toBe("Enter an email address.");
  expect(fieldProps(email).invalid).toBe(false);
  props().onValueChange("ada@example.com");
  expect(props().invalid).toBe(false);
});

test("maps a boolean field to the props of a Checkbox or Switch", () => {
  const { terms } = signUp();
  expect(checkedProps(terms)).toMatchObject({ name: "terms", checked: false });
  checkedProps(terms).onCheckedChange(true);
  expect(checkedProps(terms).checked).toBe(true);
});

test("lists field errors, then form errors, once a submit was attempted", async () => {
  const { form, email, onSubmit } = signUp();
  email.handleChange("ada");
  expect(formErrors(form.state)).toEqual([]);

  await form.handleSubmit();
  expect(formErrors(form.state)).toEqual([{ field: "email", message: "Enter an email address." }]);

  email.handleChange("ada@example.com");
  await form.handleSubmit();
  expect(formErrors(form.state)).toEqual([{ message: "Accept the terms to continue." }]);
  expect(onSubmit).not.toHaveBeenCalled();

  form.setFieldValue("terms", true);
  await form.handleSubmit();
  expect(formErrors(form.state)).toEqual([]);
  expect(onSubmit).toHaveBeenCalledWith({ email: "ada@example.com", terms: true });
});
