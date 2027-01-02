const block = 1024;

const sharedFromStart = (a: string, b: string, most: number) => {
  let at = 0;
  while (at + block <= most && a.slice(at, at + block) === b.slice(at, at + block)) at += block;
  while (at < most && a.charCodeAt(at) === b.charCodeAt(at)) at += 1;
  return at;
};

const sharedFromEnd = (a: string, b: string, most: number) => {
  const { length: endA } = a;
  const { length: endB } = b;
  let shared = 0;
  while (
    shared + block <= most &&
    a.slice(endA - shared - block, endA - shared) === b.slice(endB - shared - block, endB - shared)
  )
    shared += block;
  while (shared < most && a.charCodeAt(endA - shared - 1) === b.charCodeAt(endB - shared - 1))
    shared += 1;
  return shared;
};

export const changedSpan = (before: string, after: string) => {
  const shortest = Math.min(before.length, after.length);
  const start = sharedFromStart(before, after, shortest);
  const shared = sharedFromEnd(before, after, shortest - start);
  return { start, end: after.length - shared, oldEnd: before.length - shared };
};
