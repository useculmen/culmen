import "@culmen/css/signature-pad.css";
import { describeSignaturePad } from "@culmen/conformance/signature-pad";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { SignaturePad, type SignaturePadProps } from "./signature-pad.tsx";

describeSignaturePad((props, container) => {
  const dispose = render(() => <SignaturePad {...props} />, container);
  flush();
  return dispose;
});

const mount = (props: Partial<SignaturePadProps>) => {
  const form = document.body.appendChild(document.createElement("form"));
  form.addEventListener("submit", (event) => event.preventDefault());
  const dispose = render(() => <SignaturePad label="Signature" name="sign" {...props} />, form);
  flush();
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  const press = (name: string) =>
    userEvent.click([...form.querySelectorAll("button")].find((el) => el.textContent === name)!);
  const text = () => form.querySelector<HTMLInputElement>(".culmen-signature-pad__text");
  return { form, press, text };
};

test("keeps the name field while a given name is cleared and typed again", async () => {
  const { form, text } = mount({ defaultValue: { type: "typed", text: "Ada" } });
  const field = text()!;
  await userEvent.clear(field);
  expect(document.activeElement).toBe(field);
  await userEvent.keyboard("Bo");
  expect(text()).toBe(field);
  expect(String(new FormData(form).get("sign"))).toContain("Bo");
});

test("an empty required pad sends focus to a control the person can see", async () => {
  const { form, press } = mount({ required: true });
  await press("Type instead");
  await press("Draw instead");
  form.requestSubmit();
  expect(document.activeElement).toBe(form.querySelector("button"));
});

test("keeps focus after the only stroke is undone, and stays when a switch is refused", async () => {
  const drawn = { type: "drawn", path: "M10 10L50 50" } as const;
  const undone = mount({ defaultValue: drawn });
  await undone.press("Undo");
  expect(document.activeElement).toBe(undone.form.querySelector("button"));
  const refused = mount({ value: drawn, onValueChange: (_value, { cancel }) => cancel() });
  await refused.press("Type instead");
  expect(refused.text()).toBe(null);
});
