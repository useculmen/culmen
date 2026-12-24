import "@culmen/css/gantt.css";
import { Gantt } from "@culmen/solid/gantt";
import { useContext } from "solid-js";
import { calendar } from "../plan/days.ts";
import { PlannerContext } from "../plan/planner.ts";
import { QuickFields } from "../task/fields.tsx";

export function TimelineView(props: { onOpen: (id: string) => void }) {
  const planner = useContext(PlannerContext);
  return (
    <Gantt
      class="fill"
      aria-label="Tasks along the time"
      calendar={calendar}
      tasks={planner.tasks()}
      onTasksChange={(tasks, { move }) =>
        planner.save(tasks, planner.movedMessage(move.task, move.changes))
      }
    >
      {(task) => <QuickFields task={task} onOpen={props.onOpen} />}
    </Gantt>
  );
}
