import type { CodeLine } from "./contract.ts";

export interface CodeRun {
  id: number;
  first: number;
  lines: readonly CodeLine[];
  startsDrawn: boolean;
}

const mostInRun = 32;

const mostDrawnFirst = 3;

const endOf = ({ first, lines }: CodeRun) => first + lines.length;

export const createCodeRuns = () => {
  let lastLines: readonly CodeLine[] = [];
  let last: readonly CodeRun[] = [];
  let count = 0;
  return (lines: readonly CodeLine[]): readonly CodeRun[] => {
    if (lines === lastLines) return last;
    const shift = lines.length - lastLines.length;
    const shortest = Math.min(lines.length, lastLines.length);
    let before = 0;
    while (before < shortest && lines[before]!.id === lastLines[before]!.id) before += 1;
    let after = 0;
    while (after < shortest - before && lines.at(-1 - after)!.id === lastLines.at(-1 - after)!.id)
      after += 1;
    const isHead = (run: CodeRun) => endOf(run) <= before;
    const isTail = ({ first }: CodeRun) => first >= lastLines.length - after;
    const follow = (run: CodeRun, first: number): CodeRun => {
      const isSame = run.lines.every((line, index) => line === lines[first + index]);
      if (isSame && first === run.first) return run;
      return {
        ...run,
        first,
        lines: isSame ? run.lines : lines.slice(first, first + run.lines.length),
      };
    };
    const head = last.filter(isHead);
    const tail = last.filter((run) => !isHead(run) && isTail(run));
    const sizeBetween = () =>
      (tail[0] ? tail[0].first + shift : lines.length) -
      (head.length > 0 ? endOf(head.at(-1)!) : 0);
    while (head.length > 0 && head.at(-1)!.lines.length + sizeBetween() <= mostInRun) head.pop();
    while (tail.length > 0 && tail[0]!.lines.length + sizeBetween() <= mostInRun) tail.shift();
    const replaced = last.slice(head.length, last.length - tail.length);
    const from = head.length > 0 ? endOf(head.at(-1)!) : 0;
    const to = tail.length > 0 ? tail[0]!.first + shift : lines.length;
    const size = to - from <= 2 * mostInRun ? Math.max(to - from, 1) : mostInRun;
    const made = Array.from({ length: Math.ceil((to - from) / size) }, (_, index): CodeRun => {
      const first = from + index * size;
      const id = replaced[index]?.id ?? (count += 1);
      return {
        id,
        first,
        lines: lines.slice(first, Math.min(first + size, to)),
        startsDrawn: index < mostDrawnFirst,
      };
    });
    last = [
      ...head.map((run) => follow(run, run.first)),
      ...made,
      ...tail.map((run) => follow(run, run.first + shift)),
    ];
    lastLines = lines;
    return last;
  };
};

export const textOfLines = (lines: readonly CodeLine[]) =>
  lines.map(({ text }) => `${text}\n`).join("");

const shows = new WeakMap<Element, (isNear: boolean) => void>();

const nearby: IntersectionObserverInit & { scrollMargin: string } = {
  rootMargin: "50% 0px",
  scrollMargin: "50% 0px",
};

let observer: IntersectionObserver | undefined;

export const watchRun = (element: Element, show: (isNear: boolean) => void) => {
  observer ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) shows.get(target)?.(isIntersecting);
  }, nearby);
  shows.set(element, show);
  observer.observe(element);
  return () => {
    shows.delete(element);
    observer!.unobserve(element);
  };
};
