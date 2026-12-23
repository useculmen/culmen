import "@culmen/css/signature-pad.css";
import { describeSignaturePad } from "@culmen/conformance/signature-pad";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { SignaturePad, type SignaturePadProps } from "./signature-pad.tsx";

describeSignaturePad((props, container) => {
  const dispose = render(() => <SignaturePad {...props} />, container);
  flush();
  return dispose;
});

beforeAll(() => page.viewport(1280, 800));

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
  expect(form.checkValidity()).toBe(false);
  form.querySelector<HTMLElement>(".culmen-signature-pad__value")!.focus();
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

test("a held Enter switches to typing once and does not submit the form", async () => {
  const { form, text } = mount({});
  const submitted = vi.fn();
  form.addEventListener("submit", submitted);
  form.querySelector("button")!.focus();
  await userEvent.keyboard("{Enter>4/}");
  expect(document.activeElement).toBe(text());
  expect(submitted).not.toHaveBeenCalled();
});

test("a name of only spaces does not count as a signature", async () => {
  const { form, press, text } = mount({ required: true });
  await press("Type instead");
  await userEvent.type(text()!, "  ");
  expect(form.checkValidity()).toBe(false);
  await userEvent.type(text()!, "Ada L");
  expect(text()!.value).toBe("Ada L");
  expect(form.checkValidity()).toBe(true);
});
