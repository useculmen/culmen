import "@culmen/css/field.css";
import "@culmen/css/text-area.css";
import { describeTextArea } from "@culmen/conformance/text-area";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TextArea } from "./text-area.tsx";

describeTextArea(({ class: className, ...props }, container) =>
  mount(<TextArea {...props} className={className} />, container),
);

test("shows a controlled value and its count again after its form is reset", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(
    "abc",
    (value) => <TextArea label="Notes" value={value} characterLimit={5} />,
    form,
  );
  set("abcd");
  form.reset();
  await new Promise((done) => setTimeout(done));
  expect(form.querySelector("textarea")!.value).toBe("abcd");
  expect(form.textContent).toContain("1 character left");
  dispose();
  form.remove();
});

test("counts what a reset leaves, and ignores a limit that is no number", async () => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(
    5,
    (limit) => <TextArea label="Notes" defaultValue="abc" characterLimit={limit} />,
    form,
  );
  await userEvent.type(form.querySelector("textarea")!, "d");
  expect(form.textContent).toContain("1 character left");
  form.reset();
  await expect.poll(() => form.textContent).toContain("2 characters left");
  set(Number.NaN);
  expect(form.textContent).not.toContain("left");
  dispose();
  form.remove();
});
