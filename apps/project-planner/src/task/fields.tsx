import "@culmen/css/button.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import { Button } from "@culmen/solid/button";
import { NativeSelect } from "@culmen/solid/native-select";
import { Stack } from "@culmen/solid/stack";
import { useContext } from "solid-js";
import { PlannerContext } from "../plan/planner.ts";
import { ownerChoices, statuses, type Status, type Task } from "../plan/task.ts";

export function StatusAndOwner(props: { task: Task }) {
  const planner = useContext(PlannerContext);
  return (
    <Stack direction="row" gap="3" wrap>
      <NativeSelect
        size="sm"
        label="Status"
        items={[...statuses]}
        value={props.task.status}
        onValueChange={(status) => planner.edit(props.task.id, { status: status as Status })}
      />
      <NativeSelect
        size="sm"
        label="Owner"
        items={ownerChoices}
        value={props.task.owner}
        onValueChange={(owner) => planner.edit(props.task.id, { owner })}
      />
    </Stack>
  );
}

export function QuickFields(props: { task: Task; onOpen: (id: string) => void }) {
  return (
    <Stack gap="3" align="start">
      <StatusAndOwner task={props.task} />
      <Button variant="outline" size="sm" onClick={() => props.onOpen(props.task.id)}>
        All details
      </Button>
    </Stack>
  );
}
