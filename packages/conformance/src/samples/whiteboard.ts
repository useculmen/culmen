import { chartPicture, landscapePicture } from "./pictures.ts";
import type {
  WhiteboardContent,
  WhiteboardCustom,
  WhiteboardItem,
  WhiteboardPerson,
} from "@culmen/core/engines/whiteboard";

export const launchBoard: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "ideas",
      kind: "frame",
      order: "a0",
      x: 0,
      y: 0,
      width: 440,
      height: 260,
      text: "What went well",
    },
    {
      id: "beta",
      kind: "note",
      order: "a0",
      parent: "ideas",
      x: 24,
      y: 32,
      width: 184,
      height: 184,
      text: "The beta group found the import bug in a day",
      color: "yellow",
    },
    {
      id: "docs",
      kind: "note",
      order: "a1",
      parent: "ideas",
      x: 232,
      y: 32,
      width: 184,
      height: 184,
      text: "Docs were ready first",
      color: "green",
    },
    {
      id: "title",
      kind: "text",
      order: "a1",
      x: 496,
      y: 0,
      width: 280,
      height: 32,
      text: "Next release",
    },
    {
      id: "plan",
      kind: "shape",
      form: "rectangle",
      order: "a2",
      x: 496,
      y: 56,
      width: 160,
      height: 96,
      text: "Plan",
      color: "blue",
    },
    {
      id: "ready",
      kind: "shape",
      form: "diamond",
      order: "a3",
      x: 704,
      y: 24,
      width: 160,
      height: 160,
      text: "Ready?",
      color: "orange",
    },
    {
      id: "ship",
      kind: "shape",
      form: "ellipse",
      order: "a4",
      x: 704,
      y: 200,
      width: 160,
      height: 80,
      text: "Ship",
      color: "teal",
    },
  ],
};

export const drawnBoard: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    ...launchBoard.objects,
    {
      id: "ring",
      kind: "stroke",
      order: "b0",
      x: 471,
      y: 35,
      width: 208,
      height: 132,
      points: [
        42.2, 14.7, 73.7, 4.0, 106.5, 0.0, 136.4, 3.1, 161.6, 13.0, 182.1, 28.3, 197.9, 47.2, 207.6,
        67.5, 208.3, 87.1, 197.8, 104.4, 175.9, 118.0, 145.9, 127.2, 112.9, 131.6, 81.8, 131.0,
        55.0, 125.5, 33.1, 115.2, 15.8, 100.6, 3.9, 82.6, 0.0, 62.6, 6.8, 42.5, 25.4, 24.2, 53.3,
        10.1, 85.9, 1.7,
      ],
      color: "pink",
      thickness: "thick",
      text: "A ring around Plan",
    },
    {
      id: "wave",
      kind: "stroke",
      order: "b1",
      x: 24,
      y: 236,
      width: 182,
      height: 8,
      points: [
        0, 4.0, 13, 7.6, 26, 7.2, 39, 3.4, 52, 0.2, 65, 1.2, 78, 5.2, 91, 8.0, 104, 6.3, 117, 2.2,
        130, 0.0, 143, 2.2, 156, 6.4, 169, 7.9, 182, 5.2,
      ],
      color: "blue",
    },
    {
      id: "arrow",
      kind: "stroke",
      order: "b2",
      x: 556,
      y: 150,
      width: 134,
      height: 112,
      points: [134, 0, 116, 46, 84, 82, 44, 102, 0, 112],
    },
    {
      id: "head",
      kind: "stroke",
      order: "b3",
      x: 554,
      y: 248,
      width: 20,
      height: 30,
      points: [18, 0, 0, 14, 20, 30],
    },
  ],
};

export const signUpBoard: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "visit",
      kind: "shape",
      form: "ellipse",
      order: "a0",
      x: 0,
      y: 40,
      width: 160,
      height: 80,
      text: "Visit",
      color: "teal",
    },
    {
      id: "known",
      kind: "shape",
      form: "diamond",
      order: "a1",
      x: 256,
      y: 0,
      width: 160,
      height: 160,
      text: "Known?",
      color: "orange",
    },
    {
      id: "home",
      kind: "shape",
      form: "rectangle",
      order: "a2",
      x: 560,
      y: 32,
      width: 160,
      height: 96,
      text: "Home",
      color: "blue",
    },
    {
      id: "form",
      kind: "shape",
      form: "rectangle",
      order: "a3",
      x: 400,
      y: 256,
      width: 160,
      height: 96,
      text: "Sign up",
      color: "blue",
    },
    {
      id: "idea",
      kind: "note",
      order: "a4",
      x: 0,
      y: 208,
      width: 144,
      height: 144,
      text: "Ask for the email only",
      color: "yellow",
    },
    {
      id: "visit-known",
      kind: "connector",
      order: "a5",
      from: { object: "visit", x: 80, y: 80 },
      to: { object: "known", x: 336, y: 80 },
    },
    {
      id: "known-home",
      kind: "connector",
      order: "a6",
      from: { object: "known", x: 336, y: 80 },
      to: { object: "home", x: 640, y: 80 },
      text: "Yes",
    },
    {
      id: "known-form",
      kind: "connector",
      order: "a7",
      from: { object: "known", x: 336, y: 80 },
      to: { object: "form", x: 480, y: 304 },
      text: "No",
    },
    {
      id: "form-home",
      kind: "connector",
      order: "a8",
      line: "curved",
      from: { object: "form", x: 480, y: 304 },
      to: { object: "home", x: 640, y: 80 },
    },
    {
      id: "idea-form",
      kind: "connector",
      order: "a9",
      line: "straight",
      arrows: "none",
      color: "yellow",
      from: { object: "idea", x: 72, y: 280 },
      to: { object: "form", x: 480, y: 304 },
    },
  ],
};

export interface TaskData {
  owner: string;
  status: "To do" | "Doing" | "Done";
}

const task = (
  id: string,
  order: string,
  y: number,
  text: string,
  data: TaskData,
): WhiteboardCustom<TaskData> => ({
  id,
  kind: "custom",
  type: "task",
  order,
  x: 288,
  y,
  width: 240,
  height: 96,
  text,
  data,
});

export const taskKind = {
  id: "task",
  label: "Task",
  width: 240,
  height: 96,
  start: { text: "New task", data: { owner: "Nobody", status: "To do" } satisfies TaskData },
  describe: ({ data }: WhiteboardCustom<TaskData>) => (data ? `${data.status}, ${data.owner}` : ""),
};

export const boardPeople: readonly WhiteboardPerson[] = [
  {
    id: "mira",
    name: "Mira",
    color: "pink",
    pointer: { x: 330, y: 180 },
    selection: ["plan"],
  },
  { id: "tom", name: "Tom", color: "teal", selection: ["ready"] },
  {
    id: "planner",
    name: "Planner",
    color: "blue",
    pointer: { x: 820, y: 262 },
    selection: ["ship"],
  },
];

export const photoBoard: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "trail",
      kind: "image",
      order: "a0",
      x: 0,
      y: 0,
      width: 320,
      height: 240,
      src: landscapePicture,
      text: "Two hills under a low sun",
    },
    {
      id: "signups",
      kind: "image",
      order: "a1",
      x: 352,
      y: 0,
      width: 240,
      height: 180,
      src: chartPicture,
      text: "Sign-ups in four weeks, highest in the last",
    },
    {
      id: "lost",
      kind: "image",
      order: "a2",
      x: 624,
      y: 0,
      width: 192,
      height: 144,
      src: "blocked:floor-plan.png",
      text: "Floor plan of the new office",
    },
    {
      id: "pick",
      kind: "note",
      order: "a3",
      x: 624,
      y: 176,
      width: 192,
      height: 128,
      text: "Which one goes on the cover?",
      color: "yellow",
    },
  ],
};

export const resolvePhoto = (src: string) => (src.startsWith("blocked:") ? null : src);

export const taskBoard: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    {
      id: "goal",
      kind: "note",
      order: "a0",
      x: 0,
      y: 64,
      width: 176,
      height: 176,
      text: "People can sign in without a password",
      color: "yellow",
    },
    task("codes", "a1", 0, "Send a code by email", { owner: "Ana", status: "Done" }),
    task("limits", "a2", 128, "Limit the number of tries", { owner: "Bo", status: "Doing" }),
    {
      id: "poll",
      kind: "custom",
      type: "poll",
      order: "a3",
      x: 288,
      y: 256,
      width: 240,
      height: 64,
      text: "Which text should it say?",
    },
    {
      id: "goal-codes",
      kind: "connector",
      order: "a4",
      from: { object: "goal", x: 88, y: 152 },
      to: { object: "codes", x: 408, y: 48 },
    },
    {
      id: "goal-limits",
      kind: "connector",
      order: "a5",
      from: { object: "goal", x: 88, y: 152 },
      to: { object: "limits", x: 408, y: 176 },
    },
  ],
};

const copied = (item: WhiteboardItem, copy: number): WhiteboardItem => {
  const [x, y] = [(copy % 8) * 960, Math.floor(copy / 8) * 480];
  const id = `${item.id} ${copy}`;
  const parent = item.parent === undefined ? {} : { parent: `${item.parent} ${copy}` };
  if (item.kind !== "connector") return { ...item, ...parent, id, x: item.x + x, y: item.y + y };
  const [from, to] = [item.from, item.to].map((end) => ({
    x: end.x + x,
    y: end.y + y,
    ...(end.object !== undefined && { object: `${end.object} ${copy}` }),
  }));
  return { ...item, ...parent, id, from: from!, to: to! };
};

export const crowdedBoard = (copies: number): WhiteboardContent<WhiteboardItem> => ({
  version: 1,
  objects: Array.from({ length: copies }, (_, copy) =>
    [launchBoard, signUpBoard, taskBoard][copy % 3]!.objects.map((item) => copied(item, copy)),
  ).flat(),
});
