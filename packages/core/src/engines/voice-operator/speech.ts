import { isSameReference, type Reference } from "../../reference.ts";
import type { TimedWord } from "../voice-session/caption.ts";
import type { VoiceEvent } from "../voice-session/session.ts";
import type { PointedMoment } from "./pointing.ts";

export interface PointedSpeech {
  said: string;
  pointed: readonly (Reference & { mark: number })[];
  pointedBefore?: Reference;
}

interface Moment {
  time: number;
  at?: number | undefined;
}

interface Speech {
  id: string;
  from: Moment;
  to?: Moment;
  text: string;
  words?: readonly TimedWord[];
  isDone: boolean;
}

const noticedAfter = 300;

const silentAfter = 500;

const leadTime = 1500;

const lateTime = 1000;

const settleTime = 400;

const mostSpeeches = 3;

const mostKept = 10;

const middleOf = (sweep: readonly PointedMoment[], now: number) => {
  const { from } = sweep[0]!;
  const to = sweep.at(-1)!.to ?? now;
  return sweep.length > 1 ? (from + to) / 2 : from + Math.min((to - from) / 2, settleTime);
};

const weigh = (word: string) => word.length + 2 + (/[.,!?;:]$/.test(word) ? 5 : 0);

interface PlacedWord {
  text: string;
  middle: number;
}

interface Span {
  from: number;
  to: number;
}

const placeWords = ({ text, words }: Speech, { from, to }: Span): PlacedWord[] => {
  if (words && words.length > 0)
    return words.map((word) => ({
      text: word.text.trim(),
      middle: from + ((word.start + word.end) / 2) * 1000,
    }));
  const said = text.split(/\s+/).filter(Boolean);
  const total = said.reduce((sum, word) => sum + weigh(word), 0);
  const length = to - from;
  let before = 0;
  return said.map((word) => {
    const middle = from + ((before + (word.length + 2) / 2) / total) * length;
    before += weigh(word);
    return { text: word, middle };
  });
};

const isChosen = ({ by }: PointedMoment) => by === "press" || by === "app";

const sweepGap = 250;

const aroundPress = 1000;

const sweepsOf = (moments: readonly PointedMoment[]) => {
  const sweeps: PointedMoment[][] = [];
  for (const moment of moments) {
    const last = sweeps.at(-1)?.at(-1);
    if (last?.to !== undefined && moment.from - last.to <= sweepGap) sweeps.at(-1)!.push(moment);
    else sweeps.push([moment]);
  }
  return sweeps;
};

const withoutRepeats = (moments: readonly PointedMoment[]) =>
  moments.filter(
    ({ reference }, index) =>
      index === 0 || !isSameReference(moments[index - 1]!.reference, reference),
  );

export const createSpeeches = (now: () => number) => {
  let speeches: Speech[] = [];
  let zero = Infinity;
  const waiting = new Set<() => void>();

  const momentOf = (at: number | undefined, usual: number): Moment => {
    const time = now() - usual;
    if (at !== undefined) zero = Math.min(zero, time - at * 1000);
    return { time, at };
  };

  const timeOf = ({ time, at }: Moment) => (at === undefined ? time : zero + at * 1000);

  const spanOf = ({ from, to }: Speech): Span => {
    const start = timeOf(from);
    return { from: start, to: Math.max(start, to ? timeOf(to) : now()) };
  };

  const find = (id: string) => speeches.find((speech) => speech.id === id);

  const update = (id: string, change: Partial<Speech>) => {
    const known = find(id);
    speeches = known
      ? speeches.map((speech) => (speech === known ? { ...speech, ...change } : speech))
      : [
          ...speeches,
          { id, from: { time: now() - noticedAfter }, text: "", isDone: false, ...change },
        ].slice(-mostKept);
    for (const check of waiting) check();
  };

  const isHeard = () => speeches.every(({ isDone, to }) => isDone && to !== undefined);

  const pointedDuring = (speech: Speech, moments: readonly PointedMoment[]) => {
    const at = speeches.indexOf(speech);
    const last = speeches[at - 1];
    const next = speeches[at + 1];
    const { from: start, to: stop } = spanOf(speech);
    const first = Math.max(start - leadTime, last ? spanOf(last).to : 0);
    const end = next
      ? Math.max(stop, Math.min(stop + lateTime, spanOf(next).from - leadTime))
      : stop + lateTime;
    const inTime = moments.filter(({ from }) => from >= first && from <= end);
    const chosen = inTime.filter(isChosen);
    const isOnTheWay = (moment: PointedMoment) =>
      !isChosen(moment) && chosen.some(({ from }) => Math.abs(from - moment.from) < aroundPress);
    const marked = sweepsOf(withoutRepeats(inTime.filter((moment) => !isOnTheWay(moment))));
    const before =
      chosen.length > 0
        ? undefined
        : moments.findLast(({ from, to }) => from < first && (to ?? now()) >= start);
    return { marked, before };
  };

  const during = (speech: Speech, moments: readonly PointedMoment[]): PointedSpeech => {
    const { marked, before } = pointedDuring(speech, moments);
    const words = placeWords(speech, spanOf(speech));
    const said: string[] = [];
    let mark = 0;
    for (const { text, middle } of [...words, { text: "", middle: Infinity }]) {
      while (mark < marked.length && middleOf(marked[mark]!, now()) <= middle) {
        mark += 1;
        said.push(`⟨${mark}⟩`);
      }
      if (text) said.push(text);
    }
    return {
      said: said.join(" "),
      pointed: marked.flatMap((sweep, index) =>
        sweep.map(({ reference }) => ({ mark: index + 1, ...reference })),
      ),
      ...(before && { pointedBefore: before.reference }),
    };
  };

  return {
    hear: (event: VoiceEvent) => {
      switch (event.type) {
        case "person-started":
          return update(event.id, { from: momentOf(event.at, noticedAfter) });
        case "person-stopped":
          if (find(event.id)) update(event.id, { to: momentOf(event.at, silentAfter) });
          return;
        case "person-text": {
          const text = event.text.trim();
          if (event.done && !text) {
            speeches = speeches.filter(({ id }) => id !== event.id);
            for (const check of waiting) check();
            return;
          }
          return update(event.id, {
            text,
            isDone: event.done === true,
            ...(event.words && { words: event.words }),
            ...(event.done && find(event.id)?.to === undefined && { to: { time: now() } }),
          });
        }
      }
    },
    settled: (signal: AbortSignal, longest: number) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(finish, longest);
        const check = () => {
          if (isHeard()) finish();
        };
        function finish() {
          clearTimeout(timer);
          waiting.delete(check);
          signal.removeEventListener("abort", finish);
          resolve();
        }
        waiting.add(check);
        signal.addEventListener("abort", finish, { once: true });
        check();
      }),
    newest: () => speeches.at(-1)?.id,
    pointed: (moments: readonly PointedMoment[], id = speeches.at(-1)?.id) => {
      const speech = speeches.find((entry) => entry.id === id);
      const { marked, before } = speech
        ? pointedDuring(speech, moments)
        : { marked: [], before: undefined };
      return { during: marked.flat(), before };
    },
    read: (moments: readonly PointedMoment[]): PointedSpeech[] =>
      speeches.slice(-mostSpeeches).map((speech) => during(speech, moments)),
  };
};
