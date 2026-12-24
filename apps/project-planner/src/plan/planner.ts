import {
  dateOfDay,
  planTasks,
  type TaskChange,
  type TaskMoveRequest,
} from "@culmen/core/engines/time";
import { createToaster, undoAction } from "@culmen/solid/toast";
import { createContext, createSignal, onCleanup } from "solid-js";
import { calendar } from "./days.ts";
import { onTasksSaved, readTasks, saveTasks } from "./saved.ts";
import { names, showDates, withProgress, type Task } from "./task.ts";

export interface Move extends TaskMoveRequest {
  owner?: string;
  waitsFor?: readonly string[];
  returnTo?: HTMLElement | undefined;
}

export type MoveAnswer = "moved" | "refused" | "asks";

const moreTasks = new Intl.PluralRules("en-US");

export const createPlanner = () => {
  const toaster = createToaster();
  const [tasks, setTasks] = createSignal<readonly Task[]>(readTasks());
  const [asked, setAsked] = createSignal<Move | null>(null);

  const find = (id: string | null) => tasks().find((task) => task.id === id);
  const labelOf = (id: string) => find(id)?.label ?? id;
  const labelsOf = (ids: readonly string[]) => names.format(ids.map(labelOf));

  onCleanup(
    onTasksSaved(() => {
      setTasks(readTasks());
      setAsked(null);
      toaster.dismiss("saved");
    }),
  );

  const write = (next: readonly Task[]) => {
    setTasks(next);
    if (saveTasks(next)) toaster.dismiss("unsaved");
    else
      toaster.error("This browser did not save the plan. It is lost when you close the page.", {
        id: "unsaved",
      });
  };
  const save = (next: readonly Task[], message: string) => {
    const before = tasks();
    write(next);
    toaster.dismiss("refused");
    toaster.success(message, {
      id: "saved",
      action: undoAction({ label: "Undo", onAction: () => write(before) }),
    });
  };
  const refuse = (message: string) => {
    toaster.error(message, { id: "refused" });
    return "refused" as const;
  };

  const movedMessage = (id: string, changes: readonly TaskChange[]) => {
    const own = changes.find((change) => change.task === id);
    if (!own) return `Changed ${labelOf(id)}`;
    const count = changes.length - 1;
    const others = moreTasks.select(count) === "one" ? "other" : "others";
    return `Moved ${labelOf(id)} to ${showDates(own.to)}${count > 0 ? ` and ${count} ${others}` : ""}`;
  };

  const resultOf = ({ task: id, start, end, owner, waitsFor }: Move) => {
    const task = find(id);
    if (!task) return undefined;
    const isChanged = (owner ?? task.owner) !== task.owner || waitsFor !== undefined;
    const changed = tasks().map((entry) =>
      entry.id === id
        ? { ...entry, owner: owner ?? entry.owner, waitsFor: waitsFor ?? entry.waitsFor }
        : entry,
    );
    const next = planTasks(changed, calendar);
    const { startsBeforeEndOf, milestone } = next.row(id)!;
    const free =
      waitsFor &&
      startsBeforeEndOf.length > 0 &&
      Math.max(...startsBeforeEndOf.map((first) => next.row(first)!.span!.end));
    const first = free ? dateOfDay(milestone ? free - 1 : free) : start;
    const result = next.move({
      task: id,
      ...(first !== undefined && { start: first }),
      ...(end !== undefined && { end }),
    });
    if (result?.status === "blocked") return result;
    if (result) return { tasks: result.tasks, changes: result.move.changes };
    return isChanged ? { tasks: changed, changes: [] } : undefined;
  };
  const apply = (request: Move) => {
    const result = resultOf(request);
    if (result && "tasks" in result) save(result.tasks, movedMessage(request.task, result.changes));
  };

  return {
    toaster,
    tasks,
    find,
    labelOf,
    labelsOf,
    save,
    movedMessage,
    refuse,
    asked,
    followers: (): readonly TaskChange[] => {
      const request = asked();
      const result = request && resultOf(request);
      return result && "tasks" in result
        ? result.changes.filter((change) => change.task !== request!.task)
        : [];
    },
    stopAsking: () => setAsked(null),
    apply,
    move: (request: Move): MoveAnswer => {
      const { task: id, start, end } = request;
      const result = resultOf(request);
      if (!result) {
        const task = find(id);
        const isSame = (start ?? task?.start) === task?.start && (end ?? task?.end) === task?.end;
        return isSame ? "refused" : refuse("Tasks start and end on workdays.");
      }
      if ("by" in result)
        return refuse(`${labelOf(id)} has to wait until ${labelsOf(result.by)} ends`);
      if (result.changes.some((change) => change.task !== id)) {
        toaster.dismiss("saved");
        setAsked(request);
        return "asks";
      }
      apply(request);
      return "moved";
    },
    edit: (id: string, change: Partial<Pick<Task, "label" | "owner" | "status">>) => {
      save(
        tasks().map((task) => (task.id === id ? withProgress({ ...task, ...change }) : task)),
        `Changed ${change.label ?? labelOf(id)}`,
      );
    },
    canWaitFor: (id: string) =>
      tasks().filter(
        (other) =>
          other.id !== id &&
          planTasks(
            tasks().map((task) => (task.id === id ? { ...task, waitsFor: [other.id] } : task)),
            calendar,
          ).looped.length === 0,
      ),
    add: (task: Omit<Task, "id">) => {
      const id = crypto.randomUUID();
      save([...tasks(), withProgress({ ...task, id })], `Added ${task.label}`);
      return id;
    },
    remove: (id: string) =>
      save(
        tasks().flatMap((task) =>
          task.id === id
            ? []
            : [{ ...task, waitsFor: task.waitsFor.filter((other) => other !== id) }],
        ),
        `Deleted ${labelOf(id)}`,
      ),
  };
};

export type Planner = ReturnType<typeof createPlanner>;

export const PlannerContext = createContext<Planner>();
