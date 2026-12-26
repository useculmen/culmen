interface Replacement {
  from: number;
  to: number;
  text: string;
}

const isInPair = (text: string, at: number) =>
  at > 0 && at < text.length && text.codePointAt(at - 1)! > 0xffff;

const replacementIn = (before: string, after: string): Replacement => {
  const shortest = Math.min(before.length, after.length);
  let start = 0;
  while (start < shortest && before[start] === after[start]) start += 1;
  if (isInPair(before, start) || isInPair(after, start)) start -= 1;
  let end = 0;
  while (end < shortest - start && before.at(-1 - end) === after.at(-1 - end)) end += 1;
  if (isInPair(before, before.length - end) || isInPair(after, after.length - end)) end -= 1;
  return { from: start, to: before.length - end, text: after.slice(start, after.length - end) };
};

const isEmpty = (text: string) => text.trim() === "";

export const mergeText = (base: string, mine: string, theirs: string): string => {
  if (mine === theirs || theirs === base) return mine;
  if (mine === base || isEmpty(mine)) return theirs;
  if (isEmpty(theirs)) return mine;
  if (isEmpty(base)) return `${theirs} ${mine}`;
  const own = replacementIn(base, mine);
  const other = replacementIn(base, theirs);
  if (own.to > other.from && other.to > own.from) return mine;
  const [first, last] = other.to <= own.from ? [other, own] : [own, other];
  return (
    base.slice(0, first.from) +
    first.text +
    base.slice(first.to, last.from) +
    last.text +
    base.slice(last.to)
  );
};
