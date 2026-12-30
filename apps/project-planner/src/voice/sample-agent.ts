import type { ToolResult } from "@culmen/core/engines/bridge";
import type { PointedSpeech } from "@culmen/core/engines/voice-operator";
import { people, statuses } from "../plan/task.ts";

export type CallTool = (tool: string, input: Record<string, unknown>) => Promise<ToolResult>;

type Tasks = readonly string[];

interface Move {
  task: string;
  to: string;
  because?: string;
}

const pointingWord = /^(this|that|these|those|here)\b/i;

const wordForOne = /^(this|that)\b/i;

const numbers = [
  "zero",
  "a",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

const itemsOf = (thing: PointedSpeech["pointedBefore"]) =>
  thing?.kind === "items" ? thing.items : [];

const tasksAtWords = ({ said, pointed, pointedBefore }: PointedSpeech): Tasks[] => {
  const words: string[] = [];
  const marks: { at: number; tasks: Tasks }[] = [];
  for (const token of said.split(" ")) {
    const mark = /^⟨(\d+)⟩$/.exec(token);
    if (mark)
      marks.push({
        at: words.length - 0.5,
        tasks: pointed.filter((thing) => thing.mark === Number(mark[1])).flatMap(itemsOf),
      });
    else words.push(token);
  }
  const spots = words.flatMap((word, index) => (pointingWord.test(word) ? [index] : []));
  const nearest = (at: number) =>
    spots.toSorted((a, b) => Math.abs(a - at) - Math.abs(b - at) || b - a)[0];
  const pointedAt = spots.map((spot) => [
    ...new Set(marks.filter(({ at }) => nearest(at) === spot).flatMap((mark) => mark.tasks)),
  ]);
  const isMissing = pointedAt.some((tasks) => tasks.length === 0);
  const isUnclear = (tasks: Tasks, index: number) => {
    const spot = spots[index]!;
    const count = wordForOne.test(words[spot]!) ? 1 : numbers.indexOf(words[spot + 1] ?? "");
    return tasks.length > 1 && (isMissing || (count > 0 && count !== tasks.length));
  };
  if (pointedAt.some(isUnclear)) return spots.map(() => []);
  return pointedAt.map((tasks) => (tasks.length > 0 ? tasks : itemsOf(pointedBefore)));
};

const months = Array.from({ length: 12 }, (_, month) =>
  new Date(Date.UTC(2026, month, 1))
    .toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })
    .toLowerCase(),
);

const daysIn = (said: string) => {
  const found = /\b(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten) (day|week)s?\b/.exec(
    said,
  );
  if (!found) return undefined;
  const [, count = "", unit] = found;
  const known = /^(an?|one)$/.test(count) ? 1 : numbers.indexOf(count);
  const days = (/^\d+$/.test(count) ? Number(count) : known) * (unit === "week" ? 7 : 1);
  return /\b(earlier|sooner|back|forward)\b/.test(said) ? -days : days;
};

const monthIn = (said: string) => {
  const month = months.findIndex((name) => said.includes(`to ${name}`));
  if (month < 0) return undefined;
  const now = new Date();
  const year = now.getFullYear() + (month <= now.getMonth() ? 1 : 0);
  return `${year}-${String(month + 1).padStart(2, "0")}-01`;
};

const plain = ({ said }: PointedSpeech) => said.replace(/⟨\d+⟩ ?/g, "").toLowerCase();

const spacingIn = (said: string) => {
  if (/\b(distances?|apart)\b/.test(said)) return "keep distances";
  return /\b(same day|together|all start)\b/.test(said) ? "same start" : undefined;
};

const listed = new Intl.ListFormat("en-US");

const sayMoves = (moves: readonly Move[]) => {
  const own = moves.filter(({ because }) => !because);
  const slips = moves.filter(({ because }) => because);
  const say = (all: readonly Move[]) =>
    listed.format(all.map(({ task, to }) => `${task} to ${to}`));
  if (moves.length === 0) return "That changes no dates.";
  return `I would move ${say(own.length > 0 ? own : moves)}.${
    own.length > 0 && slips.length > 0 ? ` That also moves ${say(slips)}.` : ""
  } Keep it or undo it on the screen.`;
};

const askWhich = "Which task do you mean? Point at it while you say this.";

export const respond = async (call: CallTool): Promise<string | undefined> => {
  const pointing = await call("readPointing", {});
  if (!pointing.ok) return undefined;
  const [last, newest] = (pointing["speeches"] as readonly PointedSpeech[]).slice(-2);
  const latest = newest ?? last;
  if (!latest) return undefined;
  const spacing = spacingIn(plain(latest));
  const isAnswer =
    newest &&
    last &&
    spacing &&
    !/\b(this|these|those|here)\b/.test(plain(newest)) &&
    !monthIn(plain(newest)) &&
    monthIn(plain(last));
  const speech = isAnswer ? last : latest;
  const said = plain(speech);
  const groups = tasksAtWords(speech);
  const isCorrected = /\b(no|sorry|i mean|wait)\b(?! for)/.test(said);
  const isJoined = /\b(this|that|these|those) and (this|that|these|those)\b/.test(said);
  const isMissing = groups.some(({ length }) => length === 0);
  const joined = isMissing ? [] : [...new Set(groups.flat())];
  const named = isJoined ? joined : groups[0];
  const tasks = (isCorrected ? groups.at(-1) : named) ?? [];

  const act = async (tool: string, input: Record<string, unknown>, done: string) => {
    const result = await call(tool, input);
    if (!result.ok) return result.error;
    return tool === "moveTasks"
      ? sayMoves((result["result"] as { moves: readonly Move[] }).moves)
      : done;
  };

  if (/\btake (that|it|them) back\b/.test(said)) return act("takeBack", {}, "I took that back.");

  const waiting = "It waits for you on the screen.";
  const days = daysIn(said);
  const start = monthIn(said);
  const owner = people.findLast(({ label }) => said.includes(label.split(" ")[0]!.toLowerCase()));
  const status = statuses.find((name) => said.includes(name.toLowerCase()));

  if (/\bwaits? for\b/.test(said)) {
    const [first, after] = groups;
    if (!first?.[0] || !after?.[0]) return askWhich;
    return act("waitFor", { task: first[0], after }, waiting);
  }
  if (start === undefined && days === undefined && !owner && !status)
    return "Point at a task and say, for example, move this a week later, or give this to Mona.";
  if (tasks.length === 0) return askWhich;
  if (owner) return act("editTasks", { tasks, owner: owner.id }, waiting);
  if (status) return act("editTasks", { tasks, status }, waiting);
  return act(
    "moveTasks",
    { tasks, ...(start ? { start, ...(spacing && { spacing }) } : { days }) },
    waiting,
  );
};
