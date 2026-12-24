import "@culmen/css/segmented-control.css";
import { radioItems } from "@culmen/conformance/radios";
import { describeSegmentedControl } from "@culmen/conformance/segmented-control";
import { Profiler, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { SegmentedControl } from "./segmented-control.tsx";

describeSegmentedControl(({ class: className, ...props }, container) =>
  mount(<SegmentedControl {...props} items={radioItems} className={className} />, container),
);

const items = ["Viewer", "Editor", "Admin"];

const checked = (root: ParentNode) => root.querySelector<HTMLInputElement>("input:checked")?.value;

const press = (root: ParentNode, value: string) =>
  userEvent.click(root.querySelector(`input[value="${value}"]`)!.parentElement!);

test("renders nothing when a person picks a segment", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  let renders = 0;
  const dispose = mount(
    <StrictMode>
      <Profiler id="control" onRender={() => (renders += 1)}>
        <SegmentedControl label="Role" items={items} defaultValue="Viewer" />
      </Profiler>
    </StrictMode>,
    container,
  );
  const before = renders;
  await press(container, "Editor");
  await press(container, "Admin");
  expect(checked(container)).toBe("Admin");
  expect(renders - before).toBe(0);
  dispose();
  container.remove();
});

test.each([
  ["its own choice", {}],
  ["the value the app gives", { value: "Viewer" }],
])("shows %s again when the app refuses a change", async (_name, given) => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <SegmentedControl
      label="Role"
      items={items}
      defaultValue="Viewer"
      {...given}
      onValueChange={(_, details) => details.cancel()}
    />,
    container,
  );
  await press(container, "Editor");
  expect(checked(container)).toBe("Viewer");
  dispose();
  container.remove();
});

test.each([
  ["its default", { defaultValue: "Editor" }],
  ["the value the app gives", { value: "Editor" }],
])("goes back to %s when its form is reset", async (_name, given) => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = mount(
    <SegmentedControl label="Role" name="role" items={items} {...given} />,
    form,
  );
  const role = () => new FormData(form).get("role");
  await press(form, "Admin");
  form.reset();
  await expect.poll(role).toBe("Editor");
  await press(form, "Admin");
  expect(role()).toBe("value" in given ? "Editor" : "Admin");
  dispose();
  form.remove();
});

test("keeps the choice when the default item leaves and comes back", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    items,
    (shown) => <SegmentedControl label="Role" items={shown} defaultValue="Viewer" />,
    container,
  );
  await press(container, "Editor");
  set(["Editor", "Admin"]);
  set(items);
  expect(checked(container)).toBe("Editor");
  dispose();
  container.remove();
});

test("keeps a choice made before it hydrates", async () => {
  const control = <SegmentedControl label="Role" items={items} defaultValue="Viewer" />;
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(control);
  container.querySelector<HTMLInputElement>('input[value="Admin"]')!.click();
  const errors: unknown[] = [];
  const root = hydrateRoot(container, control, {
    onRecoverableError: (error) => errors.push(error),
  });
  await expect
    .poll(() => Object.keys(container.querySelector("fieldset")!).join())
    .toContain("__reactProps");
  expect(checked(container)).toBe("Admin");
  expect(errors).toEqual([]);
  root.unmount();
  container.remove();
});
