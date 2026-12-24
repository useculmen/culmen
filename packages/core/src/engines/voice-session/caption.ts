export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

export interface Caption {
  write: (text: string, words?: readonly TimedWord[]) => void;
  play: (levels: readonly number[]) => void;
  finish: () => void;
  text: () => string;
  heard: () => string;
  playedFor: () => number;
  isExact: () => boolean;
  pace: () => number | undefined;
}

export const frameLength = 20;

export const usualPace = 0.44;

const shortGap = 6;

const faintest = 0.0002;

const audible = 0.002;

const noPause = 0.8;

const longPause = 25;

const settledAfter = 750;

interface Word {
  end: number;
  weight: number;
  endsSentence: boolean;
}

interface Pause {
  start: number;
  end: number;
  voiced: number;
}

interface Stop {
  cost: number;
  voiced: number;
  pause: number;
  isPause: boolean;
  before: Stop | undefined;
}

const longSigns = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{N}]/u;

const weigh = (word: string) =>
  [...word].reduce((sum, sign) => sum + (longSigns.test(sign) ? 3 : 1), 2);

const wordsIn = (text: string): Word[] => {
  const words: Word[] = [];
  for (const { segment, index, isWordLike } of new Intl.Segmenter(undefined, {
    granularity: "word",
  }).segment(text)) {
    const last = words.at(-1);
    if (isWordLike)
      words.push({ end: index + segment.length, weight: weigh(segment), endsSentence: false });
    else if (last && segment.trim()) {
      last.end = index + segment.length;
      last.endsSentence ||= /[.!?。！？…]/u.test(segment);
    }
  }
  return words;
};

const levelAt = (sorted: readonly number[], share: number) =>
  sorted[Math.floor((sorted.length - 1) * share)] ?? 0;

const voicedIn = (levels: readonly number[]): boolean[] => {
  const sorted = levels.toSorted((a, b) => a - b);
  const loud = levelAt(sorted, 0.95);
  const quiet = Math.min(Math.max(loud * 0.04, levelAt(sorted, 0.1) * 2), loud * 0.15);
  return levels.map((level) => level > Math.max(quiet, faintest));
};

const pausesIn = (voiced: readonly boolean[]) => {
  const pauses: Pause[] = [];
  let count = 0;
  let index = 0;
  while (index < voiced.length) {
    if (voiced[index]) {
      count += 1;
      index += 1;
      continue;
    }
    const next = voiced.indexOf(true, index);
    const end = next === -1 ? voiced.length : next;
    if (end - index < shortGap) count += end - index;
    else if (index > 0 && next !== -1) pauses.push({ start: index, end, voiced: count });
    index = end;
  }
  return { pauses, count };
};

const misfit = (voiced: number, pace: number, weight: number) =>
  Math.log((Math.max(voiced, 0.01) * pace) / weight);

export function createCaption(paceBefore?: () => number | undefined): Caption {
  let text = "";
  let timed: TimedWord[] | undefined = [];
  let levels: number[] = [];
  let frames = 0;
  let firstAudible = -1;
  let earlierPace: number | undefined;
  let isStarted = false;
  let lastVoiced = 0;
  let settledWords = 0;
  let settledEnd = 0;
  let settledWeight = 0;
  let settledVoiced = 0;
  let isFinished = false;

  const pace = () => {
    const voiced = settledVoiced + lastVoiced;
    if (voiced === 0) return earlierPace;
    const lastWeight = isFinished
      ? wordsIn(text)
          .slice(settledWords)
          .reduce((sum, { weight }) => sum + weight, 0)
      : 0;
    return (settledWeight + lastWeight + (earlierPace ?? usualPace) * 100) / (voiced + 100);
  };

  const estimate = () => {
    const words = wordsIn(text).slice(settledWords);
    const { pauses, count } = pausesIn(voicedIn(levels));
    const rate = pace() ?? usualPace;
    const sentences: { words: number; weight: number }[] = [];
    let open = { words: 0, weight: 0 };
    for (const { weight, endsSentence } of words) {
      open = { words: open.words + 1, weight: open.weight + weight };
      if (!endsSentence) continue;
      sentences.push(open);
      open = { words: 0, weight: 0 };
    }

    let stops: Stop[] = [{ cost: 0, voiced: 0, pause: -1, isPause: false, before: undefined }];
    let best = { cost: Infinity, stop: stops[0]!, sentence: 0 };
    for (let sentence = 0; stops.length > 0; sentence += 1) {
      const weight = sentences[sentence]?.weight ?? Infinity;
      for (const stop of stops) {
        const cost = stop.cost + Math.max(0, misfit(count - stop.voiced, rate, weight));
        if (cost < best.cost) best = { cost, stop, sentence };
      }
      if (weight === Infinity) break;
      const paused = pauses.flatMap(({ start, end, voiced }, pause) => {
        const reached = stops
          .filter((stop) => stop.pause < pause && stop.voiced < voiced)
          .map((stop) => ({
            stop,
            cost: stop.cost + Math.abs(misfit(voiced - stop.voiced, rate, weight)),
          }));
        if (reached.length === 0) return [];
        const { stop, cost } = reached.reduce((a, b) => (b.cost < a.cost ? b : a));
        const length = Math.min(end - start, longPause) / longPause;
        return [{ cost: cost + 0.2 - 0.6 * length, voiced, pause, isPause: true, before: stop }];
      });
      const cheapest = stops
        .filter((stop) => stop.voiced + weight / rate < count)
        .toSorted((a, b) => a.cost - b.cost)[0];
      stops = cheapest
        ? [
            ...paused,
            {
              cost: cheapest.cost + noPause,
              voiced: cheapest.voiced + weight / rate,
              pause: cheapest.pause,
              isPause: false,
              before: cheapest,
            },
          ]
        : paused;
    }

    let said = 0;
    for (const { words: length } of sentences.slice(0, best.sentence)) said += length;
    const limit = said + (sentences[best.sentence]?.words ?? Infinity);
    let left = (count - best.stop.voiced) * rate;
    let place = said;
    while (place < words.length && place < limit && words[place]!.weight * 0.3 <= left) {
      left -= words[place]!.weight;
      place += 1;
    }
    return { place, words, sentences, pauses, ...best };
  };

  const settle = ({ stop, sentence, sentences, pauses }: ReturnType<typeof estimate>) => {
    const isSettled = (pause: number) => pauses[pause]!.end <= levels.length - settledAfter;
    let last: Stop | undefined = stop;
    let count = sentence;
    while (last?.before && !(last.isPause && isSettled(last.pause))) {
      last = last.before;
      count -= 1;
    }
    if (!last?.isPause) return;
    for (const { words, weight } of sentences.slice(0, count)) {
      settledWords += words;
      settledWeight += weight;
    }
    settledEnd = wordsIn(text)[settledWords - 1]!.end;
    settledVoiced += last.voiced;
    levels = levels.slice(pauses[last.pause]!.end);
  };

  const playedFor = () =>
    firstAudible === -1 ? 0 : (frames - firstAudible) * frameLength + (timed?.[0]?.start ?? 0);

  return {
    write: (delta, words) => {
      text += delta;
      if (words?.length && timed) timed.push(...words);
      else if (delta.trim()) timed = undefined;
    },
    play: (given) => {
      if (!isStarted) earlierPace = paceBefore?.();
      isStarted = true;
      if (firstAudible === -1) {
        const first = given.findIndex((level) => level > audible);
        if (first !== -1) firstAudible = frames + first;
      }
      frames += given.length;
      if (!isFinished) levels.push(...given);
    },
    finish: () => {
      if (isFinished) return;
      if (!timed) lastVoiced = pausesIn(voicedIn(levels)).count;
      isFinished = true;
      levels = [];
    },
    text: () => text,
    playedFor,
    isExact: () => timed !== undefined,
    pace,
    heard: () => {
      if (isFinished) return text;
      if (timed) {
        if (firstAudible === -1) return "";
        const played = playedFor();
        const heard = timed.filter(({ start, end }) => (start + end) / 2 <= played);
        let end = 0;
        for (const word of heard) {
          const found = text.indexOf(word.text, end);
          if (found !== -1) end = found + word.text.length;
        }
        return text.slice(0, end);
      }
      const found = estimate();
      const start = settledEnd;
      settle(found);
      const { place, words } = found;
      return text.slice(0, place === words.length ? text.length : (words[place - 1]?.end ?? start));
    },
  };
}
