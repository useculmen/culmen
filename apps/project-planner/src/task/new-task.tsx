import "@culmen/css/date-picker.css";
import "@culmen/css/dialog.css";
import "@culmen/css/form.css";
import { defineFields } from "@culmen/core/engines/form";
import { DatePicker } from "@culmen/solid/date-picker";
import { Dialog } from "@culmen/solid/dialog";
import { Form } from "@culmen/solid/form";
import { createMemo, Show, useContext } from "solid-js";
import { firstWorkday, lastWorkday } from "../plan/days.ts";
import { PlannerContext } from "../plan/planner.ts";
import { ownerChoices } from "../plan/task.ts";

export interface NewTask {
  start: string;
  end: string;
  owner: string;
}

const fields = defineFields([
  { name: "label", label: "Name", type: "text", required: true },
  {
    name: "owner",
    label: "Owner",
    type: "choice",
    control: "select",
    options: ownerChoices,
    required: true,
  },
  {
    name: "start",
    label: "Start",
    type: "date",
    problems: { missing: "Choose the first day." },
    required: true,
  },
  { name: "end", label: "End", type: "date", description: "Leave it empty for a milestone." },
]);

export function NewTaskDialog(props: { draft: NewTask | null; onClose: () => void }) {
  const planner = useContext(PlannerContext);
  const draft = createMemo<NewTask | null>((last) => props.draft ?? last ?? null);
  return (
    <Dialog.Root
      open={props.draft !== null}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Dialog.Content size="sm">
        <Dialog.Title>New task</Dialog.Title>
        <Show when={draft()} keyed>
          {(first) => (
            <Form.Root
              fields={fields}
              defaultValues={first}
              controls={{
                start: (control) => <DatePicker {...control} />,
                end: (control) => <DatePicker {...control} />,
              }}
              check={({ start, end }) =>
                end && start && end < start
                  ? { end: "The task has to end after it starts." }
                  : undefined
              }
              onSave={({ label, owner, ...days }) => {
                const start = firstWorkday(days.start);
                const end = days.end && lastWorkday(days.end);
                planner.add({
                  label: label.trim(),
                  owner,
                  start,
                  ...(end && { end: end < start ? start : end }),
                  status: "To do",
                  waitsFor: [],
                });
                props.onClose();
              }}
            >
              <Dialog.Body>
                <Form.Fields />
              </Dialog.Body>
              <Dialog.Actions>
                <Dialog.Close variant="outline">Cancel</Dialog.Close>
                <Form.Submit>Add task</Form.Submit>
              </Dialog.Actions>
            </Form.Root>
          )}
        </Show>
      </Dialog.Content>
    </Dialog.Root>
  );
}
