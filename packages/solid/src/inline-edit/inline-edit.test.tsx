import "@culmen/css/inline-edit.css";
import { describeInlineEdit } from "@culmen/conformance/inline-edit";
import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { InlineEdit } from "./inline-edit.tsx";

describeInlineEdit((props, container) => {
  const dispose = render(() => <InlineEdit label="project name" {...props} />, container);
  flush();
  return dispose;
});

const stop = (event: Event) => event.stopImmediatePropagation();

test("keeps what the person types when the app gives a new text meanwhile", async () => {
  const [name, setName] = createSignal("Apollo");
  const dispose = render(
    () => <InlineEdit label="project name" value={name()} onValueChange={setName} />,
    document.body,
  );
  onTestFinished(dispose);
  flush();
  await userEvent.click(document.querySelector("button")!);
  await userEvent.keyboard("Atl");
  setName("Artemis");
  flush();
  await userEvent.keyboard("as");
  expect(document.querySelector("input")!.value).toBe("Atlas");
  await userEvent.keyboard("{Enter}");
  expect(document.querySelector("button")!.textContent).toBe("Atlas");
});

test("opens and closes from outside", async () => {
  const [editing, setEditing] = createSignal(false);
  const dispose = render(
    () => (
      <InlineEdit
        label="project name"
        defaultValue="Apollo"
        editing={editing()}
        onEditingChange={setEditing}
      />
    ),
    document.body,
  );
  onTestFinished(dispose);
  setEditing(true);
  flush();
  expect(document.activeElement).toBe(document.querySelector("input"));
  await userEvent.keyboard("Atlas{Enter}");
  expect(document.body.textContent).toContain("Atlas");
});

test("drops the typed text when the app closes, disables or removes the field", async () => {
  const changes: string[] = [];
  const [editing, setEditing] = createSignal(true);
  const [disabled, setDisabled] = createSignal(false);
  const [shown, setShown] = createSignal(true);
  const dispose = render(
    () => (
      <Show when={shown()}>
        <InlineEdit
          label="project name"
          defaultValue="Apollo"
          editing={editing()}
          disabled={disabled()}
          onValueChange={(value) => changes.push(value)}
        />
      </Show>
    ),
    document.body,
  );
  onTestFinished(dispose);
  flush();
  await userEvent.keyboard("Atlas");
  setEditing(false);
  flush();
  expect(document.activeElement).toBe(document.querySelector("button"));
  setEditing(true);
  flush();
  await userEvent.keyboard("Atlas");
  setDisabled(true);
  flush();
  expect(document.querySelector("button")!.textContent).toBe("Apollo");
  setDisabled(false);
  flush();
  await userEvent.keyboard("Atlas");
  setShown(false);
  flush();
  expect(changes).toEqual([]);
});

test("reports every text while the app keeps the field open", async () => {
  const changes: string[] = [];
  const dispose = render(
    () => (
      <InlineEdit
        label="project name"
        defaultValue="Apollo "
        editing
        required
        onValueChange={(value) => changes.push(value)}
      />
    ),
    document.body,
  );
  onTestFinished(dispose);
  flush();
  const input = document.querySelector("input")!;
  await userEvent.keyboard("{Enter}");
  await userEvent.fill(input, "Atlas");
  await userEvent.keyboard("{Enter}");
  await userEvent.fill(input, "Artemis");
  await userEvent.tab();
  expect(changes).toEqual(["Atlas", "Artemis"]);
  await userEvent.fill(input, "");
  await userEvent.tab();
  expect(input.getAttribute("aria-invalid")).toBe("true");
});

test("leaves a rename that arrives while the typed text is back to what it was", async () => {
  const changes: string[] = [];
  const [name, setName] = createSignal("Apollo");
  onTestFinished(
    render(
      () => (
        <InlineEdit
          label="project name"
          value={name()}
          defaultEditing
          onValueChange={(value) => changes.push(value)}
        />
      ),
      document.body,
    ),
  );
  flush();
  await userEvent.keyboard("{End}x{Backspace}");
  setName("Artemis");
  flush();
  await userEvent.tab();
  expect(changes).toEqual([]);
  expect(document.querySelector("button")!.textContent).toBe("Artemis");
});

test("returns focus where the browser sends no blur for a removed field", async () => {
  const [editing, setEditing] = createSignal(true);
  onTestFinished(
    render(() => <InlineEdit label="project name" editing={editing()} />, document.body),
  );
  flush();
  window.addEventListener("blur", stop, true);
  onTestFinished(() => window.removeEventListener("blur", stop, true));
  setEditing(false);
  flush();
  expect(document.activeElement).toBe(document.querySelector("button"));
});
