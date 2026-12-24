"use client";

import "@culmen/css/gantt.css";
import { useState } from "react";
import { Gantt } from "./gantt.tsx";
import type { GanttTask } from "./types.ts";

const plan: GanttTask[] = [
  { id: "design", label: "Design", start: "2027-03-01", end: "2027-03-05", progress: 100 },
  { id: "build", label: "Build", start: "2027-03-08", end: "2027-03-19", waitsFor: ["design"] },
  { id: "launch", label: "Launch", start: "2027-03-22", waitsFor: ["build"] },
];

export function Example() {
  const [tasks, setTasks] = useState(plan);
  return (
    <Gantt
      aria-label="Launch plan"
      tasks={tasks}
      onTasksChange={setTasks}
      calendar={{ workdays: [1, 2, 3, 4, 5] }}
    />
  );
}
