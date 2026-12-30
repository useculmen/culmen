import { defineAction, type ActionContext, type OfferedAction } from "@culmen/core/engines/bridge";
import {
  createStagedChanges,
  isWaiting,
  type ChangeWrite,
  type WriteResult,
} from "@culmen/core/engines/operate";
import { dateOfDay, dayOf, planTasks } from "@culmen/core/engines/time";
import { calendar, firstWorkday, today } from "./days.ts";
import { moveTask } from "./move.ts";
import type { Planner } from "./planner.ts";
import {
  nameOf,
  people,
  showDates,
  statuses,
  withProgress,
  type Status,
  type Task,
} from "./task.ts";

interface Dates {
  start: string;
  end?: string;
}

const datesOf = ({ start, end }: Task): Dates => ({ start, ...(end !== undefined && { end }) });

const parts = {
  dates: {
    label: "dates",
    read: datesOf as (task: Task) => unknown,
    write: (task: Task, value: unknown): Task => ({ ...task, ...(value as Dates) }),
  },
  owner: {
    label: "owner",
    read: ({ owner }: Task): unknown => owner,
    write: (task: Task, value: unknown): Task => ({ ...task, owner: value as string }),
  },
  status: {
    label: "status",
    read: ({ status }: Task): unknown => status,
    write: (task: Task, value: unknown): Task => withProgress({ ...task, status: value as Status }),
  },
  waitsFor: {
    label: "waits for",
    read: ({ waitsFor }: Task): unknown => waitsFor,
    write: (task: Task, value: unknown): Task => ({
      ...task,
      waitsFor: value as readonly string[],
    }),
  },
} as const;

type Part = keyof typeof parts;

interface Request {
  task: string;
  part: Part;
  value: unknown;
}

const partNames = Object.keys(parts) as Part[];

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const change = (tasks: readonly Task[], id: string, part: Part, value: unknown) =>
  tasks.map((task) => (task.id === id ? parts[part].write(task, value) : task));

const taskIds = { type: "list", of: "string", holds: "The ids of the tasks" } as const;

const neededTaskIds = { ...taskIds, required: true } as const;

export const askSpacing = "Should they all start on that day, or keep the distances between them?";

const startsTooEarly = (tasks: readonly Task[], id: string) =>
  planTasks(tasks, calendar).row(id)?.startsBeforeEndOf ?? [];

export const createProposals = (planner: Planner) => {
  const { labelOf, labelsOf } = planner;

  const write = async (writes: readonly ChangeWrite[]): Promise<WriteResult[]> => {
    const current = planner.tasks();
    const valueOf = ({ target, key }: ChangeWrite) => {
      const task = current.find(({ id }) => id === target);
      return task && { now: parts[key as Part].read(task) };
    };
    const fits = (entry: ChangeWrite) => equal(valueOf(entry)?.now, entry.expected);
    const apply = (entries: readonly ChangeWrite[]) =>
      entries.reduce(
        (tasks, { target, key, value }) => change(tasks, target, key as Part, value),
        current,
      );
    const next = apply(writes.filter(fits));
    const hasLostTask = ({ key, value }: ChangeWrite) =>
      key === "waitsFor" &&
      (value as readonly string[]).some((first) => !current.some(({ id }) => id === first));
    const early = next.find(
      ({ id }) => startsTooEarly(next, id).length > startsTooEarly(current, id).length,
    );
    const isRefused = ({ key }: ChangeWrite) =>
      early !== undefined && (key === "dates" || key === "waitsFor");
    const allowed = writes.filter(
      (entry) => fits(entry) && !hasLostTask(entry) && !isRefused(entry),
    );
    if (allowed.length > 0)
      planner.save(
        apply(allowed),
        `Changed ${labelsOf([...new Set(allowed.map(({ target }) => target))])}`,
      );
    return writes.map((entry) => {
      const value = valueOf(entry);
      if (!value) return { status: "rejected", message: "This task is no longer in the plan." };
      if (!fits(entry)) return { status: "conflict", current: value.now };
      if (hasLostTask(entry))
        return { status: "rejected", message: "It would wait for a task that was deleted." };
      if (!isRefused(entry)) return { status: "saved" };
      const first = labelsOf(startsTooEarly(next, early!.id));
      return {
        status: "rejected",
        message: `${early!.label} has to wait until ${first} ends. Keep all of these changes together.`,
      };
    });
  };

  const staged = createStagedChanges({
    write,
    text: (value, { key }) => {
      if (value === undefined || value === null) return undefined;
      if (key === "dates") return showDates(value as Dates);
      if (key === "owner") return nameOf(value as string);
      if (key === "waitsFor") return labelsOf(value as readonly string[]) || undefined;
      return undefined;
    },
  });

  const proposed = () =>
    staged
      .changes()
      .filter((entry) => isWaiting(entry) && planner.find(entry.target) !== undefined)
      .reduce<readonly Task[]>(
        (tasks, { target, key, after }) => change(tasks, target, key as Part, after),
        planner.tasks(),
      );

  let requests: readonly Request[] = [];

  const known = (ids: readonly string[]) => {
    const missing = ids.filter((id) => !planner.find(id));
    if (missing.length > 0) throw new Error(`There is no task with the id ${missing.join(", ")}.`);
    if (ids.length === 0) throw new Error("Name at least one task.");
    return ids;
  };

  const follow = (tasks: readonly Task[], { task: id, part, value }: Request) => {
    if (part === "owner" || part === "status") return change(tasks, id, part, value);
    if (part === "dates" && tasks.find((task) => task.id === id)!.start === value) return tasks;
    const result = moveTask(tasks, {
      task: id,
      ...(part === "dates" ? { start: value as string } : { waitsFor: value as readonly string[] }),
    });
    if (result?.status === "blocked")
      throw new Error(`${labelOf(id)} has to wait until ${labelsOf(result.by)} ends.`);
    return result?.tasks ?? tasks;
  };

  const isOpen = ({ task, part }: Request) => staged.waitingAt(task, part) !== undefined;

  const isInPlan = (id: string) => planner.find(id) !== undefined;

  const isPossible = ({ task, part, value }: Request) =>
    isInPlan(task) && (part !== "waitsFor" || (value as readonly string[]).every(isInPlan));

  let turn: Promise<unknown> = Promise.resolve();

  const inTurn = <T>(work: () => Promise<T>) => {
    const result = turn.then(work);
    turn = result.catch(() => undefined);
    return result;
  };

  const proposeNow = async (
    asked: readonly Request[],
    stage: (changes: Parameters<ActionContext["stage"]>[1]) => void,
    isKept: (request: Request) => boolean,
  ) => {
    const isReplaced = (last: Request) =>
      asked.some(({ task, part }) => task === last.task && part === last.part);
    staged.clear();
    const all = [
      ...requests.filter(
        (last) => isOpen(last) && isPossible(last) && isKept(last) && !isReplaced(last),
      ),
      ...asked,
    ];
    const next = all.reduce(follow, planner.tasks());
    if (planTasks(next, calendar).looped.length > 0)
      throw new Error("These tasks would wait for each other in a circle.");
    const shown = new Map(proposed().map((task) => [task.id, task]));
    const changes = next.flatMap((task) =>
      partNames.flatMap((key) => {
        const { label, read } = parts[key];
        const after = read(task);
        if (equal(read(shown.get(task.id)!), after)) return [];
        const before = read(planner.find(task.id)!);
        return [{ target: task.id, key, label: `${task.label}: ${label}`, before, after }];
      }),
    );
    const replaced = staged
      .changes()
      .filter(isWaiting)
      .filter(
        ({ target, key }) =>
          !isInPlan(target) ||
          changes.some((entry) => entry.target === target && entry.key === key),
      );
    if (replaced.length > 0) await staged.undo(replaced.map(({ id }) => id));
    const wanted = changes.filter(({ before, after }) => !equal(before, after));
    if (wanted.length > 0) stage(wanted);
    requests = all;
    return next;
  };

  const propose = (
    asked: readonly Request[],
    stage: Parameters<typeof proposeNow>[1],
    isKept: (request: Request) => boolean = () => true,
  ) => inTurn(() => proposeNow(asked, stage, isKept));

  const actions: Record<string, OfferedAction> = {
    readPlan: defineAction(
      {
        summary:
          "Read the tasks of the plan with their ids, dates, owner, status and what they wait for, and the changes that wait for the person",
        inputs: {},
        effect: "read",
      },
      () => ({
        today: today(),
        people,
        tasks: planner.tasks(),
        waitingForPerson: staged
          .changes()
          .filter(isWaiting)
          .map(({ target, key, after }) => ({ task: target, key, after })),
      }),
    ),
    moveTasks: defineAction(
      {
        summary:
          "Propose new dates for tasks, by a number of days or to a start date. Tasks that wait for them move too, and the result lists every move. They are counted from the saved plan, so a second call for a task replaces the first",
        inputs: {
          tasks: neededTaskIds,
          days: { type: "number", holds: "How many calendar days later. Below 0 is earlier" },
          start: {
            type: "string",
            holds:
              "The new first day, as YYYY-MM-DD, in place of days. With several tasks, give spacing too",
          },
          spacing: {
            type: "option",
            options: ["same start", "keep distances"],
            holds:
              "What start means for several tasks: they all start that day, or the earliest does and the others keep their distance from it. Leave it out unless the person said which. The call then fails, and you ask them",
          },
        },
        effect: "change",
      },
      async ({ tasks: ids, days, start, spacing }, { stage }) => {
        const saved = planner.tasks();
        const asked = known(ids)
          .map((id) => saved.find((task) => task.id === id)!)
          .toSorted((a, b) => (a.start < b.start ? -1 : 1));
        const from = start === undefined ? undefined : dayOf(start);
        const shift = from === undefined ? days : from - dayOf(asked[0]!.start)!;
        if (shift === undefined || !Number.isInteger(shift))
          throw new Error("Give days as a whole number, or start as YYYY-MM-DD.");
        const isSpread = asked.some((task) => task.start !== asked[0]!.start);
        if (from !== undefined && isSpread && spacing === undefined) throw new Error(askSpacing);
        const startOf = (task: Task) =>
          from !== undefined && spacing === "same start" ? from : dayOf(task.start)! + shift;
        const next = await propose(
          asked.map((task) => ({
            task: task.id,
            part: "dates",
            value: firstWorkday(dateOfDay(startOf(task))),
          })),
          (changes) => stage(staged, changes),
        );
        return {
          moves: next.flatMap((task) => {
            const last = planner.find(task.id)!;
            return equal(datesOf(last), datesOf(task))
              ? []
              : [
                  {
                    task: task.label,
                    from: showDates(last),
                    to: showDates(task),
                    ...(!ids.includes(task.id) && { because: "it waits for another task" }),
                  },
                ];
          }),
        };
      },
    ),
    editTasks: defineAction(
      {
        summary: "Propose another owner or status for tasks. The person keeps or undoes it",
        inputs: {
          tasks: neededTaskIds,
          owner: {
            type: "option",
            options: people.map(({ id }) => id),
            holds: `The id of the person. ${people.map(({ id, label }) => `${id} (${label})`).join(", ")}`,
          },
          status: { type: "option", options: [...statuses], holds: "How far the work is" },
        },
        effect: "change",
      },
      async ({ tasks: ids, owner, status }, { stage }) => {
        await propose(
          known(ids).flatMap((task): Request[] => [
            ...(owner === undefined ? [] : [{ task, part: "owner" as const, value: owner }]),
            ...(status === undefined ? [] : [{ task, part: "status" as const, value: status }]),
          ]),
          (changes) => stage(staged, changes),
        );
      },
    ),
    waitFor: defineAction(
      {
        summary:
          "Propose that a task waits for others, so it starts after they end. It adds to what the task waits for already",
        inputs: {
          task: { type: "string", required: true, holds: "The id of the task that waits" },
          after: { ...neededTaskIds, holds: "The ids of the tasks that must end first" },
        },
        effect: "change",
      },
      async ({ task: id, after }, { stage }) => {
        known([id, ...after]);
        const waitsFor = [...new Set([...planner.find(id)!.waitsFor, ...after])];
        await propose([{ task: id, part: "waitsFor", value: waitsFor }], (changes) =>
          stage(staged, changes),
        );
      },
    ),
    takeBack: defineAction(
      {
        summary:
          "Take back proposals that still wait for the person, for some tasks, or all of them when no task is named. Use it first when the person corrects what you proposed",
        inputs: { tasks: taskIds },
        effect: "change",
      },
      async ({ tasks: ids }, { stage }) => {
        await propose(
          [],
          (changes) => stage(staged, changes),
          ({ task }) => ids !== undefined && !ids.includes(task),
        );
      },
    ),
  };

  return { staged, actions };
};

export type Proposals = ReturnType<typeof createProposals>;
