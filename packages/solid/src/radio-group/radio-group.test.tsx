import "@culmen/css/radio-group.css";
import { describeRadioGroup, radioGroupItems } from "@culmen/conformance/radio-group";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { RadioGroup } from "./radio-group.tsx";

describeRadioGroup((props, container) => {
  const dispose = render(() => <RadioGroup {...props} items={radioGroupItems} />, container);
  flush();
  return dispose;
});

test("keeps the choice when the default option leaves and comes back", async () => {
  const [items, setItems] = createSignal(["Weekly", "Monthly"]);
  onTestFinished(
    render(
      () => <RadioGroup label="Billing" defaultValue="Weekly" items={items()} />,
      document.body,
    ),
  );
  flush();
  await userEvent.click(document.querySelector('input[value="Monthly"]')!);
  setItems(["Monthly"]);
  flush();
  setItems(["Weekly", "Monthly"]);
  flush();
  expect(document.querySelector<HTMLInputElement>("input:checked")!.value).toBe("Monthly");
});

test("a card is one target and reads its description after its name", async () => {
  const items = [
    { value: "free", label: "Free", description: "One project." },
    { value: "pro", label: "Pro", description: "Any number of projects." },
  ];
  onTestFinished(render(() => <RadioGroup card label="Plan" items={items} />, document.body));
  flush();
  await userEvent.click(document.querySelectorAll(".culmen-radio-group__item-description")[1]!);
  const input = document.querySelector<HTMLInputElement>("input:checked")!;
  await expect.element(input).toHaveAccessibleName("Pro");
  await expect.element(input).toHaveAccessibleDescription("Any number of projects.");
});
