import "@culmen/css/checklist.css";
import { describeChecklist } from "@culmen/conformance/checklist";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { Button } from "../button/button.tsx";
import { Checklist, type ChecklistTask } from "./checklist.tsx";

const task = (id: string, status: ChecklistTask["status"]) => ({ id, label: id, status });

describeChecklist(({ withActions, ...props }, container) => {
  const dispose = render(
    () => (
      <Checklist {...props}>
        {withActions ? (given) => <Button size="sm">Open {given().id}</Button> : undefined}
      </Checklist>
    ),
    container,
  );
  flush();
  return dispose;
});

test("keeps the pressed button and its focus when a task becomes done, and moves the next mark on", () => {
  const [tasks, setTasks] = createSignal([task("one", "pending"), task("two", "pending")]);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Checklist title="Get started" tasks={tasks()}>
        {(given) => given().id === "one" && <Button>Start</Button>}
      </Checklist>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const button = host.querySelector("button")!;
  button.focus();
  const before = [...host.querySelectorAll("li")];
  setTasks([task("one", "done"), task("two", "pending")]);
  flush();
  const after = [...host.querySelectorAll("li")];
  expect(after.map((item) => item.hasAttribute("data-next"))).toEqual([false, true]);
  for (const [index, item] of after.entries()) expect(item).toBe(before[index]);
  expect(document.activeElement).toBe(button);
  expect(host.querySelector(".culmen-checklist__count")!.textContent).toBe("1 of 2 done");
});
