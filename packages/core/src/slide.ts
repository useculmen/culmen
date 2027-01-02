export interface Slide {
  dropped: number;
  kept: number;
}

export const slideOf = <T>(before: readonly T[], next: readonly T[]): Slide | undefined => {
  const dropped = next.length === 0 ? -1 : before.indexOf(next[0]!);
  if (dropped === -1) return undefined;
  const most = Math.min(before.length - dropped, next.length);
  let kept = 1;
  while (kept < most && before[dropped + kept] === next[kept]) kept += 1;
  return { dropped, kept };
};
