import "@culmen/css/button.css";
import "@culmen/css/date-picker.css";
import "@culmen/css/dialog.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-field.css";
import { Button } from "@culmen/solid/button";
import { DatePicker } from "@culmen/solid/date-picker";
import { Dialog } from "@culmen/solid/dialog";
import { NativeSelect } from "@culmen/solid/native-select";
import { Stack } from "@culmen/solid/stack";
import { TextField } from "@culmen/solid/text-field";
import { createMemo, createSignal, Show, useContext } from "solid-js";
import { firstWorkday, lastWorkday } from "../plan/days.ts";
import { PlannerContext } from "../plan/planner.ts";
import { ownerChoices } from "../plan/task.ts";

export interface NewTask {
  start: string;
  end: string;
  owner: string;
}

const problemWith = (start: string, end: string) => {
  if (!start) return { start: "Choose the first day." };
  return end && end < start ? { end: "The task has to end after it starts." } : undefined;
};

export function NewTaskDialog(props: { draft: NewTask | null; onClose: () => void }) {
  const planner = useContext(PlannerContext);
  const [problem, setProblem] = createSignal<{ start?: string; end?: string } | undefined>();
  const draft = createMemo<NewTask | null>((last) => props.draft ?? last ?? null);
  const close = () => {
    setProblem(undefined);
    props.onClose();
  };
  const add = (form: HTMLFormElement) => {
    const data = new FormData(form);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    const found = problemWith(read("start"), read("end"));
    setProblem(found);
    if (found) return;
    const start = firstWorkday(read("start"));
    const end = read("end") && lastWorkday(read("end"));
    planner.add({
      label: read("label"),
      owner: read("owner"),
      start,
      ...(end && { end: end < start ? start : end }),
      status: "To do",
      waitsFor: [],
    });
    close();
  };
  return (
    <Dialog.Root
      open={props.draft !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Content size="sm">
        <Dialog.Title>New task</Dialog.Title>
        <Show when={draft()} keyed>
          {(first) => (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                add(event.currentTarget);
              }}
            >
              <Dialog.Body>
                <Stack gap="4">
                  <TextField label="Name" name="label" pattern=".*\S.*" required />
                  <NativeSelect
                    label="Owner"
                    name="owner"
                    items={ownerChoices}
                    defaultValue={first.owner}
                  />
                  <DatePicker
                    label="Start"
                    name="start"
                    defaultValue={first.start}
                    error={problem()?.start}
                  />
                  <DatePicker
                    label="End"
                    name="end"
                    description="Leave it empty for a milestone."
                    defaultValue={first.end}
                    error={problem()?.end}
                  />
                </Stack>
              </Dialog.Body>
              <Dialog.Actions>
                <Dialog.Close variant="outline">Cancel</Dialog.Close>
                <Button type="submit">Add task</Button>
              </Dialog.Actions>
            </form>
          )}
        </Show>
      </Dialog.Content>
    </Dialog.Root>
  );
}
