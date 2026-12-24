import { describe, expect, test } from "vitest";
import {
  arrangeSteps,
  readingTime,
  stagesOf,
  stageCards,
  stepLinks,
  zoomToFit,
  type Box,
  type FlowArrangement,
  type FlowStep,
} from "./index.ts";

const step = (id: string, stage: string, ...next: string[]): FlowStep => ({
  id,
  stage,
  title: id,
  ...(next.length > 0 && {
    next: next.map((link) => {
      const [to = "", label] = link.split(":");
      return label ? { to, label } : { to };
    }),
  }),
});

const short: FlowStep[] = [
  step("sign-up", "Registration"),
  step("confirm", "Registration"),
  step("plan", "Billing", "home:Free", "pay:Pro"),
  step("pay", "Billing", "home:Paid", "plan:Card declined"),
  step("home", "Everyday use"),
  step("signed-out", "Sign out"),
];

const long: FlowStep[] = [
  step("open", "Arrive", "join:New here", "login:Has an account"),
  step("login", "Arrive", "home:Signed in", "reset:Forgot password", "company:Company login"),
  step("reset", "Arrive", "login"),
  step("company", "Arrive", "home"),
  step("join", "Registration"),
  step("code", "Registration", "who", "resend:Code expired"),
  step("resend", "Registration", "code"),
  step("who", "Onboarding", "solo:Just me", "team:My team"),
  step("solo", "Onboarding", "trial"),
  step("team", "Onboarding"),
  step("invite", "Onboarding", "trial"),
  step("trial", "Billing", "home:Try it first", "plans:Buy now"),
  step("plans", "Billing"),
  step("card", "Billing", "paid:Paid", "bank:Bank check", "declined:Declined"),
  step("paid", "Billing", "home"),
  step("bank", "Billing", "paid"),
  step("declined", "Billing", "card:Try again"),
  step("home", "Everyday use", "project:Open", "settings:Settings", "bye:Sign out", "ended:Over"),
  step("project", "Everyday use", "home:Back"),
  step("ended", "Everyday use", "plans:See plans"),
  step("settings", "Account", "cancel:Cancel plan"),
  step("cancel", "Account", "home:Keep it", "export:Go ahead"),
  step("export", "Account"),
  step("bye", "Sign out"),
];

const screen = { width: 320, height: 456 };
const room = { width: 1200, height: 560 };

const crosses = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const topOf = (flow: FlowArrangement, stage: string) =>
  flow.stages.find((each) => each.stage === stage)!.y;

const time = (words: number) =>
  readingTime({ id: "a", title: "A", description: "word ".repeat(words) });

const pairs = <T>(list: readonly T[]) =>
  list.flatMap((a, index) => list.slice(index + 1).map((b) => [a, b] as const));

const linesBehindScreens = ({ links, steps }: FlowArrangement) =>
  links.flatMap(({ id, points }) =>
    points.slice(1).flatMap(([x, y], index) => {
      const [fromX, fromY] = points[index]!;
      const line = {
        x: Math.min(x, fromX),
        y: Math.min(y, fromY),
        width: Math.abs(x - fromX),
        height: Math.abs(y - fromY),
      };
      return steps.filter((each) => crosses(line, each)).map((each) => `${id} behind ${each.id}`);
    }),
  );

describe.each([
  ["a short flow", short],
  ["a long flow", long],
  ["the stages of a long flow", stageCards(long)],
  ["a long flow without stages", long.map((each) => ({ ...each, stage: "" }))],
])("%s", (_, steps) => {
  test.each([false, true])("keeps every line clear of the screens, going down: %s", (down) => {
    const flow = arrangeSteps(steps, { screen, room, down });
    expect(flow.links).toHaveLength(stepLinks(steps).length);
    expect(linesBehindScreens(flow)).toEqual([]);
    expect(pairs(flow.steps).filter(([a, b]) => crosses(a, b))).toEqual([]);
    expect(pairs(flow.stages).filter(([a, b]) => crosses(a, b))).toEqual([]);
    for (const [x, y] of flow.links.flatMap(({ points }) => points)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(flow.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(flow.height);
    }
  });
});

test("a short flow stays in one line and a long one wraps between stages", () => {
  const line = arrangeSteps(short, { screen, room });
  expect(topOf(line, "Sign out")).toBe(topOf(line, "Registration"));
  const wrapped = arrangeSteps(long, { screen, room });
  expect(topOf(wrapped, "Sign out")).toBeGreaterThan(topOf(wrapped, "Arrive"));
  const unwrapped = arrangeSteps(long, { screen, room: { width: 1e5, height: 1e5 } });
  expect(zoomToFit(wrapped, room)).toBeGreaterThan(zoomToFit(unwrapped, room));
});

test("a stage too long for one line wraps inside its frame", () => {
  const steps = Array.from({ length: 20 }, (_, index) => ({
    id: `${index}`,
    title: "A",
    stage: "B",
  }));
  const flow = arrangeSteps(steps, { screen, room });
  expect(new Set(flow.steps.map(({ y }) => y)).size).toBeGreaterThan(1);
  expect(flow.stages).toHaveLength(1);
  expect(linesBehindScreens(flow)).toEqual([]);
});

test("a step leads to the one below it unless next says otherwise", () => {
  const steps = [
    { id: "a", title: "A" },
    { id: "b", title: "B", next: [{ to: "gone" }, { to: "a", label: "Again" }] },
    { id: "c", title: "C", next: [] },
  ];
  expect(stepLinks(steps).map(({ from, to, label, count }) => [from, to, label, count])).toEqual([
    ["a", "b", undefined, 1],
    ["b", "a", "Again", 1],
  ]);
});

test("stages lead where their steps lead, and a step without one stands alone", () => {
  const steps = [{ id: "start", title: "Open the site" }, ...short];
  expect(stagesOf(steps)).toEqual(["Registration", "Billing", "Everyday use", "Sign out"]);
  const cards = stageCards(steps);
  const titles = new Map(cards.map(({ id, title }) => [id, title]));
  expect(cards.map(({ title, next }) => [title, next!.map(({ to }) => titles.get(to))])).toEqual([
    ["Open the site", ["Registration"]],
    ["Registration", ["Billing"]],
    ["Billing", ["Everyday use"]],
    ["Everyday use", ["Sign out"]],
    ["Sign out", []],
  ]);
});

test("a step named like a stage stays apart from it", () => {
  const steps = [step("a", "Billing"), { id: "Billing", title: "Lonely" }];
  expect(stageCards(steps).map(({ title }) => title)).toEqual(["Billing", "Lonely"]);
});

test("a step without a stage keeps its place in the list", () => {
  const steps = [
    { id: "start", title: "Start" },
    step("a", "A"),
    step("b", "B"),
    { id: "end", title: "End" },
  ];
  const lefts = arrangeSteps(steps, { screen, room }).steps.map(({ x }) => x);
  expect(lefts).toEqual(lefts.toSorted((a, b) => a - b));
});

test("the first of two steps with one id counts", () => {
  const steps = [step("a", "X"), step("b", "Y"), step("c", "X"), step("a", "Y")];
  expect(arrangeSteps(steps, { screen, room }).steps.map(({ id }) => id)).toHaveLength(3);
});

test("an empty flow, one step and a step that leads to itself have a place", () => {
  expect(arrangeSteps([], { screen, room }).steps).toEqual([]);
  expect(arrangeSteps([{ id: "a", title: "A" }], { screen, room }).links).toEqual([]);
  const itself = arrangeSteps([{ id: "a", title: "A", next: [{ to: "a" }] }], { screen, room });
  expect(linesBehindScreens(itself)).toEqual([]);
});

test("a longer description stays longer on screen, within limits", () => {
  expect(time(0)).toBe(3_000);
  expect(time(15)).toBeGreaterThan(time(8));
  expect(time(500)).toBe(12_000);
});
