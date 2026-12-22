export interface ConversationWindow {
  start: number;
  end: number;
  before: number;
  after: number;
}

export const turnOffset = (sizes: readonly number[], gap: number, index: number): number =>
  sizes.slice(0, index).reduce((total, size) => total + size + gap, 0);

export function windowConversation(
  sizes: readonly number[],
  gap: number,
  scrollTop: number,
  viewportSize: number,
  overscan: number,
): ConversationWindow {
  const count = sizes.length;
  let offset = 0;
  let first = count;
  let last = count;
  for (let index = 0; index < count; index += 1) {
    const bottom = offset + sizes[index]!;
    if (first === count && bottom > scrollTop) first = index;
    if (offset >= scrollTop + viewportSize) {
      last = index;
      break;
    }
    offset = bottom + gap;
  }
  if (first === count) first = Math.max(0, count - 1);
  const start = Math.max(0, first - overscan);
  const end = Math.min(count, Math.max(last, first + 1) + overscan);
  const span = (from: number, to: number) => {
    let total = 0;
    for (let index = from; index < to; index += 1) total += sizes[index]! + gap;
    return total;
  };
  return { start, end, before: span(0, start), after: span(end, count) };
}
