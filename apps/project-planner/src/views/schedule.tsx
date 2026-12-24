import "@culmen/css/avatar.css";
import "@culmen/css/resource-timeline.css";
import "@culmen/css/scheduler.css";
import type {
  ScheduleChangeDetails,
  ScheduledEvent,
  ScheduleView,
} from "@culmen/core/engines/time";
import { Avatar } from "@culmen/solid/avatar";
import { ResourceTimeline } from "@culmen/solid/resource-timeline";
import { Scheduler } from "@culmen/solid/scheduler";
import { createMemo, Show, useContext } from "solid-js";
import { PlannerContext } from "../plan/planner.ts";
import { people } from "../plan/task.ts";
import { QuickFields } from "../task/fields.tsx";
import type { NewTask } from "../task/new-task.tsx";

const tones = { "To do": "neutral", Doing: "neutral", Done: "success" } as const;

const views: readonly ScheduleView[] = ["month"];
const peopleViews: readonly ScheduleView[] = ["week", "month"];

interface ScheduleViewProps {
  onOpen: (id: string) => void;
  onAdd: (task: NewTask) => void;
}

const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

const useSchedule = (props: ScheduleViewProps) => {
  const planner = useContext(PlannerContext);
  const events = createMemo(() =>
    planner.tasks().map(({ id, label, start, end = start, owner, status }): ScheduledEvent => ({
      id,
      title: label,
      start,
      end,
      resource: owner,
      tone: tones[status],
    })),
  );
  const change = (_events: ScheduledEvent[], details: ScheduleChangeDetails) => {
    const { event, from, to } = details.move;
    const isResized = details.reason === "submit" || from.start === to.start || from.end === to.end;
    const isMilestone = planner.find(event)?.end === undefined;
    if (isMilestone && to.start !== to.end) {
      planner.refuse(`${planner.labelOf(event)} is a milestone, so it has one day.`);
      details.cancel();
      return;
    }
    const isDated = from.start !== to.start || from.end !== to.end;
    const answer = planner.move({
      task: event,
      ...(isDated && { start: to.start }),
      ...(isDated && isResized && !isMilestone && { end: to.end }),
      ...(to.resource !== undefined && { owner: to.resource }),
    });
    if (answer === "asks") details.ask();
    if (answer === "refused") details.cancel();
  };
  const fields = (event: ScheduledEvent) => (
    <Show when={planner.find(event.id)}>
      {(task) => <QuickFields task={task()} onOpen={props.onOpen} />}
    </Show>
  );
  return { events, change, fields };
};

export function CalendarView(props: ScheduleViewProps) {
  const schedule = useSchedule(props);
  return (
    <Scheduler
      class="fill"
      aria-label="Tasks by day"
      timeZone={timeZone}
      defaultView="month"
      views={views}
      events={schedule.events()}
      onEventsChange={schedule.change}
      onSlotSelect={({ start, end }) => props.onAdd({ start, end, owner: people[0]!.id })}
    >
      {schedule.fields}
    </Scheduler>
  );
}

export function PeopleView(props: ScheduleViewProps) {
  const schedule = useSchedule(props);
  return (
    <ResourceTimeline
      class="fill"
      aria-label="Tasks by person"
      timeZone={timeZone}
      defaultView="month"
      views={peopleViews}
      resources={people}
      resourceLabel="Person"
      resourceContent={(person) => (
        <>
          <Avatar name={person.label} size="sm" aria-hidden="true" />
          {person.label}
        </>
      )}
      events={schedule.events()}
      onEventsChange={schedule.change}
      onSlotSelect={({ start, end, resource }) => props.onAdd({ start, end, owner: resource })}
    >
      {schedule.fields}
    </ResourceTimeline>
  );
}
