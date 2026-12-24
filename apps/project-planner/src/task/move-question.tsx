import "@culmen/css/alert-dialog.css";
import { AlertDialog } from "@culmen/solid/alert-dialog";
import { createMemo, For, useContext } from "solid-js";
import { PlannerContext, type Move } from "../plan/planner.ts";
import { showDates } from "../plan/task.ts";

export function MoveQuestion() {
  const planner = useContext(PlannerContext);
  const shown = createMemo<{ request: Move; followers: ReturnType<typeof planner.followers> }>(
    (last) => {
      const request = planner.asked();
      return request ? { request, followers: planner.followers() } : last!;
    },
  );
  return (
    <AlertDialog.Root
      open={planner.asked() !== null}
      onOpenChange={(open) => {
        if (!open) planner.stopAsking();
      }}
    >
      <AlertDialog.Content finalFocus={() => shown()?.request.returnTo}>
        <AlertDialog.Title>{`Move ${(shown()?.followers.length ?? 0) + 1} tasks?`}</AlertDialog.Title>
        <AlertDialog.Description>
          {`${planner.labelOf(shown()?.request.task ?? "")} moves, and these tasks wait for it.`}
        </AlertDialog.Description>
        <AlertDialog.Body>
          <ul class="followers">
            <For each={shown()?.followers ?? []} keyed={(change) => change.task}>
              {(change) => (
                <li>
                  {`${planner.labelOf(change().task)}: ${showDates(change().from)} to ${showDates(change().to)}`}
                </li>
              )}
            </For>
          </ul>
        </AlertDialog.Body>
        <AlertDialog.Actions>
          <AlertDialog.Close variant="outline">Cancel</AlertDialog.Close>
          <AlertDialog.Close onClick={() => planner.apply(shown().request)}>
            Move them
          </AlertDialog.Close>
        </AlertDialog.Actions>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
