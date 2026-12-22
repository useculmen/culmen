import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";

export interface GanttTask {
  id: string;
  label: string;
  start?: string;
  end?: string;
  parent?: string;
  waitsFor?: readonly string[];
  progress?: number;
}

export interface TaskDates {
  start: string;
  end?: string;
}

export interface TaskChange {
  task: string;
  from: TaskDates;
  to: TaskDates;
}

export interface TaskMove {
  task: string;
  changes: readonly TaskChange[];
}

export interface TaskMoveRequest {
  task: string;
  start?: string;
  end?: string;
}

export interface GanttChangeDetails extends ChangeDetails {
  move: TaskMove;
}

export const ganttData = {
  tasks: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the task that no other has" },
      label: { type: "string", required: true, holds: "The visible name of the task" },
      start: {
        type: "string",
        holds:
          "The first day, as YYYY-MM-DD. Leave it out when the task has no date yet, or has other tasks under it",
      },
      end: {
        type: "string",
        holds: "The last day, as YYYY-MM-DD. A task with a start and no end is a milestone",
      },
      parent: {
        type: "string",
        holds: "The id of the task it is under. That task then spans the tasks under it",
      },
      waitsFor: {
        type: "list",
        of: "string",
        holds: "The ids of the tasks that must end before this one starts",
      },
      progress: { type: "number", holds: "How much is done, from 0 to 100" },
    },
    holds: "The tasks, in the order they are shown",
  },
} as const satisfies Record<string, DataSpec>;

export const ganttActions = {
  move: {
    summary:
      "Move a task to other days, or change how long it takes. Tasks that wait for it move later when they have to",
    inputs: {
      task: { type: "string", required: true, holds: "The id of the task" },
      start: {
        type: "string",
        holds: "Its new first day, as YYYY-MM-DD. The task keeps its length when end is left out",
      },
      end: { type: "string", holds: "Its new last day, as YYYY-MM-DD" },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
