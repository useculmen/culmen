import "@culmen/css/button.css";
import "@culmen/css/combobox.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/drawer.css";
import "@culmen/css/inline-edit.css";
import type { ChangeDetails } from "@culmen/core";
import { Button } from "@culmen/solid/button";
import { Combobox } from "@culmen/solid/combobox";
import { DatePicker } from "@culmen/solid/date-picker";
import { Drawer } from "@culmen/solid/drawer";
import { InlineEdit } from "@culmen/solid/inline-edit";
import { Stack } from "@culmen/solid/stack";
import { createMemo, Show, useContext } from "solid-js";
import { PlannerContext, type Move } from "../plan/planner.ts";
import type { Task } from "../plan/task.ts";
import { StatusAndOwner } from "./fields.tsx";

export function TaskDrawer(props: {
  task: Task | undefined;
  onClose: () => void;
  focusAfter: () => HTMLElement | undefined;
}) {
  const planner = useContext(PlannerContext);
  const task = createMemo<Task | undefined>((last) => props.task ?? last);
  const move = (request: Move, { event, cancel }: ChangeDetails) => {
    const returnTo = event?.target instanceof HTMLInputElement ? event.target : undefined;
    if (planner.move({ ...request, returnTo }) === "moved") return;
    cancel();
    if (event instanceof KeyboardEvent) event.preventDefault();
  };
  return (
    <Drawer.Root
      open={props.task !== undefined}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Drawer.Content finalFocus={props.focusAfter}>
        <Show when={task()?.id} keyed>
          {(id) => (
            <>
              <Drawer.Header>
                <Drawer.Title>
                  <InlineEdit
                    label="Task name"
                    required
                    value={task()!.label}
                    onValueChange={(label) => planner.edit(id, { label })}
                  />
                </Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <Stack gap="4">
                  <StatusAndOwner task={task()!} />
                  <DatePicker
                    label={task()!.end ? "Start" : "Date"}
                    value={task()!.start}
                    onValueChange={(start, details) => {
                      if (start) move({ task: id, start }, details);
                    }}
                  />
                  <Show when={task()!.end}>
                    {(end) => (
                      <DatePicker
                        label="End"
                        value={end()}
                        min={task()!.start}
                        onValueChange={(next, details) => {
                          if (next) move({ task: id, end: next }, details);
                        }}
                      />
                    )}
                  </Show>
                  <Combobox
                    label="Waits for"
                    description="It starts after these tasks end."
                    multiple
                    items={planner.canWaitFor(id).map((other) => ({
                      value: other.id,
                      label: other.label,
                    }))}
                    value={[...task()!.waitsFor]}
                    onValueChange={(waitsFor, details) => move({ task: id, waitsFor }, details)}
                  />
                </Stack>
              </Drawer.Body>
              <Drawer.Footer>
                <Button
                  variant="outline"
                  danger
                  onClick={() => {
                    planner.remove(id);
                    props.onClose();
                  }}
                >
                  Delete task
                </Button>
              </Drawer.Footer>
            </>
          )}
        </Show>
      </Drawer.Content>
    </Drawer.Root>
  );
}
