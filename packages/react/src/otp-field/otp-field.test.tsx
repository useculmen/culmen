import "@culmen/css/field.css";
import "@culmen/css/otp-field.css";
import { describeOtpField } from "@culmen/conformance/otp-field";
import { expect, test } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { OtpField } from "./otp-field.tsx";

describeOtpField(({ class: className, ...props }, container) =>
  mount(<OtpField {...props} className={className} />, container),
);

test.each([
  [1000, 32],
  [-1, 1],
  [Number.NaN, 6],
  [undefined, 6],
  [4.5, 4],
])("draws a code of %s characters with %d boxes", (length, boxes) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <OtpField label="Code" {...(length === undefined ? {} : { length })} />,
    container,
  );
  expect(container.querySelectorAll(".culmen-otp-field__slot")).toHaveLength(boxes);
  expect(container.querySelector("input")!.maxLength).toBe(boxes);
  dispose();
  container.remove();
});

test("submits the code of the app after a reset", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(
    "",
    (code) => <OtpField label="Code" name="code" required length={4} value={code} />,
    form,
  );
  set("1234");
  form.reset();
  await expect.poll(() => new FormData(form).get("code")).toBe("1234");
  expect(form.checkValidity()).toBe(true);
  dispose();
  form.remove();
});
