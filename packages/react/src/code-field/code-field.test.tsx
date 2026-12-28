import "@culmen/css/code-field.css";
import "@culmen/css/dialog.css";
import { describeCodeField } from "@culmen/conformance/code-field";
import { useState } from "react";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Dialog } from "../dialog/index.ts";
import { CodeField } from "./code-field.tsx";

describeCodeField(({ class: className, ...props }, container) =>
  mount(<CodeField {...props} className={className} />, container),
);

const drawn = (host: HTMLElement) => host.querySelector(".culmen-code-field__code")!.textContent;

function Following({ start }: { start: string }) {
  const [value, setValue] = useState(start);
  return (
    <CodeField
      label="Query"
      language="sql"
      value={value}
      onValueChange={(next, details) => {
        if (next.includes(";")) details.cancel();
        else setValue(next);
      }}
    />
  );
}

const area = () => document.querySelector("textarea");
const options = () => document.querySelectorAll('[role="option"]');

test("draws what the app sets, and what stays when the app refuses a change", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    "select 1",
    (start) => <Following key={start} start={start} />,
    host,
  );
  await userEvent.type(host.querySelector("textarea")!, "{End}2;3");
  expect(host.querySelector("textarea")!.value).toBe("select 123");
  expect(drawn(host)).toBe("select 123");
  set("delete");
  expect(host.querySelector("textarea")!.value).toBe("delete");
  expect(drawn(host)).toBe("delete");
  dispose();
  host.remove();
});

test("says how many problems are left", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    [{ line: 1, message: "Close the bracket" }],
    (problems) => <CodeField label="Query" problems={problems} />,
    host,
  );
  const status = host.querySelector('[role="status"]')!;
  expect(status.textContent).toBe("");
  set([]);
  await expect.poll(() => status.textContent, { timeout: 3000 }).toBe("No problems");
  dispose();
  host.remove();
});

test("inside a dialog, shows its suggestions on top and Escape does one thing at a time", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = mount(
    <Dialog.Root defaultOpen>
      <Dialog.Content>
        <Dialog.Title>Edit</Dialog.Title>
        <Dialog.Body>
          <CodeField label="Query" completions={["alpha", "alps"]} tabIndents />
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Root>,
    host,
  );
  await expect.poll(area).not.toBeNull();
  area()!.focus();
  await userEvent.keyboard("al");
  await expect.poll(() => options().length).toBe(2);
  const { x, y } = options()[0]!.getBoundingClientRect();
  expect(options()[0]!.contains(document.elementFromPoint(x + 5, y + 5))).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => options().length).toBe(0);
  expect(area()!.checkVisibility()).toBe(true);
  expect(document.activeElement).toBe(area());
  await userEvent.keyboard("{Escape}");
  expect(area()!.checkVisibility()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => area()?.checkVisibility() ?? false).toBe(false);
  dispose();
  host.remove();
});
