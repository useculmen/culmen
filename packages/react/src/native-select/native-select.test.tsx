import "@culmen/css/field.css";
import "@culmen/css/native-select.css";
import { describeNativeSelect, nativeSelectItems } from "@culmen/conformance/native-select";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { NativeSelect } from "./native-select.tsx";

describeNativeSelect(({ class: className, ...props }, container) =>
  mount(<NativeSelect {...props} items={nativeSelectItems} className={className} />, container),
);

const role = (form: HTMLFormElement) => new FormData(form).get("role");

test("keeps an option chosen without a value when another prop changes", () => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(
    false,
    (invalid) => (
      <NativeSelect label="Role" name="role" items={nativeSelectItems} invalid={invalid} />
    ),
    form,
  );
  set(true);
  expect(role(form)).toBe("viewer");
  dispose();
  form.remove();
});

test.each([
  ["its default", { defaultValue: "editor" }],
  ["the value the app gives", { value: "editor" }],
])("goes back to %s when its form is reset", async (_name, given) => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = mount(
    <NativeSelect label="Role" name="role" items={nativeSelectItems} {...given} />,
    form,
  );
  await userEvent.selectOptions(form.querySelector("select")!, "admin");
  form.reset();
  await expect.poll(() => role(form)).toBe("editor");
  await userEvent.selectOptions(form.querySelector("select")!, "admin");
  expect(role(form)).toBe("value" in given ? "editor" : "admin");
  dispose();
  form.remove();
});
