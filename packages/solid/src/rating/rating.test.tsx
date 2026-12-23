import "@culmen/css/rating.css";
import { describeRating } from "@culmen/conformance/rating";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Rating } from "./rating.tsx";

describeRating((props, container) => {
  const dispose = render(() => <Rating {...props} />, container);
  flush();
  return dispose;
});

test("shows the score just given once it is read only, and still resets after", async () => {
  const [sent, setSent] = createSignal(true);
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(
    () => <Rating label="Food" name="food" defaultValue={2} readOnly={sent()} />,
    form,
  );
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  flush();
  const score = () => form.querySelector("[role=img]")!.ariaLabel;
  expect(score()).toContain("2");
  setSent(false);
  flush();
  await userEvent.click(form.querySelectorAll("input")[3]!);
  setSent(true);
  flush();
  expect(score()).toContain("4");
  setSent(false);
  flush();
  expect(new FormData(form).get("food")).toBe("4");
  form.reset();
  await expect.poll(() => new FormData(form).get("food")).toBe("2");
});
