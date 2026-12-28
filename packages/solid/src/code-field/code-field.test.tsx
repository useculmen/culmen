import "@culmen/css/code-field.css";
import "@culmen/css/dialog.css";
import { describeCodeField } from "@culmen/conformance/code-field";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Dialog } from "../dialog/dialog.tsx";
import { CodeField } from "./code-field.tsx";

describeCodeField((props, container) => {
  const dispose = render(() => <CodeField {...props} />, container);
  flush();
  return dispose;
});

const drawn = (host: HTMLElement) => host.querySelector(".culmen-code-field__code")!.textContent;

const area = () => document.querySelector("textarea");
const options = () => document.querySelectorAll('[role="option"]');

test("draws what the app sets, and what stays when the app refuses a change", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const [value, setValue] = createSignal("select 1");
  const dispose = render(
    () => (
      <CodeField
        label="Query"
        language="sql"
        value={value()}
        onValueChange={(next, details) => {
          if (next.includes(";")) details.cancel();
          else setValue(next);
        }}
      />
    ),
    host,
  );
  flush();
  const input = host.querySelector("textarea")!;
  await userEvent.type(input, "{End}2;3");
  flush();
  expect(input.value).toBe("select 123");
  expect(drawn(host)).toBe("select 123");
  setValue("delete");
  flush();
  expect(input.value).toBe("delete");
  expect(drawn(host)).toBe("delete");
  dispose();
  host.remove();
});

test("says how many problems are left", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const [problems, setProblems] = createSignal([{ line: 1, message: "Close the bracket" }]);
  const dispose = render(() => <CodeField label="Query" problems={problems()} />, host);
  flush();
  const status = host.querySelector('[role="status"]')!;
  expect(status.textContent).toBe("");
  setProblems([]);
  flush();
  await expect.poll(() => status.textContent, { timeout: 3000 }).toBe("No problems");
  dispose();
  host.remove();
});

test("inside a dialog, shows its suggestions on top and Escape does one thing at a time", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Dialog.Root defaultOpen>
        <Dialog.Content>
          <Dialog.Title>Edit</Dialog.Title>
          <Dialog.Body>
            <CodeField label="Query" completions={["alpha", "alps"]} tabIndents />
          </Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    ),
    host,
  );
  flush();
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
