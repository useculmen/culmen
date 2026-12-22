import "@culmen/css/field.css";
import "@culmen/css/otp-field.css";
import { describeOtpField } from "@culmen/conformance/otp-field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { OtpField } from "./otp-field.tsx";

describeOtpField((props, container) => {
  const dispose = render(() => <OtpField {...props} />, container);
  flush();
  return dispose;
});

test.each([
  [1000, 32],
  [-1, 1],
  [Number.NaN, 6],
  [undefined, 6],
  [4.5, 4],
])("draws a code of %s characters with %d boxes", (length, boxes) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <OtpField label="Code" {...({ length } as { length: number })} />,
    container,
  );
  flush();
  expect(container.querySelectorAll(".culmen-otp-field__slot")).toHaveLength(boxes);
  expect(container.querySelector("input")!.maxLength).toBe(boxes);
  dispose();
  container.remove();
});
