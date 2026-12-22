import "@culmen/css/field.css";
import { describeField } from "@culmen/conformance/field";
import { expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Field } from "./field.tsx";

describeField(({ class: className, ...props }, container) =>
  mount(
    <Field {...props} className={className}>
      {(control) => <input {...control} />}
    </Field>,
    container,
  ),
);

test("null and false leave out the description and the error", () => {
  const container = document.body.appendChild(document.createElement("main"));
  const dispose = mount(
    <Field label="Name" description={null} error={false}>
      {(control) => <input {...control} />}
    </Field>,
    container,
  );
  expect(container.querySelectorAll("p")).toHaveLength(0);
  expect(container.querySelector("input")!.hasAttribute("aria-describedby")).toBe(false);
  dispose();
  container.remove();
});
