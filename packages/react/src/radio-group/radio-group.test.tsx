import "@culmen/css/radio-group.css";
import { describeRadioGroup, radioGroupItems } from "@culmen/conformance/radio-group";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { RadioGroup } from "./radio-group.tsx";

describeRadioGroup(({ class: className, ...props }, container) =>
  mount(<RadioGroup {...props} items={radioGroupItems} className={className} />, container),
);

test.each([
  ["its default", { defaultValue: "Pro" }],
  ["the value the app gives", { value: "Pro" }],
])("goes back to %s when its form is reset", async (_name, given) => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = mount(
    <RadioGroup label="Plan" name="plan" items={["Free", "Pro"]} {...given} />,
    form,
  );
  const plan = () => new FormData(form).get("plan");
  const free = form.querySelector<HTMLInputElement>('[value="Free"]')!;
  await userEvent.click(free);
  form.reset();
  await expect.poll(plan).toBe("Pro");
  await userEvent.click(free);
  expect(plan()).toBe("value" in given ? "Pro" : "Free");
  dispose();
  form.remove();
});

test("keeps the choice when the default option leaves and comes back", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    ["Weekly", "Monthly"],
    (items) => <RadioGroup label="Billing" defaultValue="Weekly" items={items} />,
    container,
  );
  await userEvent.click(container.querySelector('input[value="Monthly"]')!);
  set(["Monthly"]);
  set(["Weekly", "Monthly"]);
  expect(container.querySelector<HTMLInputElement>("input:checked")!.value).toBe("Monthly");
  dispose();
  container.remove();
});
