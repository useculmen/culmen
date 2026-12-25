import "@culmen/css/checklist.css";
import { describeChecklist } from "@culmen/conformance/checklist";
import { expect, onTestFinished, test } from "vitest";
import { Button } from "../button/button.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Checklist, type ChecklistTask } from "./index.ts";

const task = (id: string, status: ChecklistTask["status"]) => ({ id, label: id, status });

describeChecklist(({ class: className, withActions, ...props }, container) =>
  mount(
    <Checklist {...props} className={className}>
      {withActions ? ({ id }) => <Button size="sm">Open {id}</Button> : undefined}
    </Checklist>,
    container,
  ),
);

test("keeps the pressed button and its focus when a task becomes done, and moves the next mark on", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    [task("one", "pending"), task("two", "pending")],
    (tasks) => (
      <Checklist title="Get started" tasks={tasks}>
        {({ id }) => id === "one" && <Button>Start</Button>}
      </Checklist>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const button = host.querySelector("button")!;
  button.focus();
  const before = [...host.querySelectorAll("li")];
  set([task("one", "done"), task("two", "pending")]);
  const after = [...host.querySelectorAll("li")];
  expect(after.map((item) => item.hasAttribute("data-next"))).toEqual([false, true]);
  for (const [index, item] of after.entries()) expect(item).toBe(before[index]);
  expect(document.activeElement).toBe(button);
  expect(host.querySelector(".culmen-checklist__count")!.textContent).toBe("1 of 2 done");
});
