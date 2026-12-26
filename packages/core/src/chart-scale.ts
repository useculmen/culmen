export type Span = readonly [low: number, high: number];

const stepOf = ([low, high]: Span, count: number) => {
  const step = (high - low) / count;
  const power = Math.floor(Math.log10(step));
  const error = step / 10 ** power;
  const factor =
    error >= Math.sqrt(50) ? 10 : error >= Math.sqrt(10) ? 5 : error >= Math.sqrt(2) ? 2 : 1;
  return power < 0
    ? { size: 1, parts: 10 ** -power / factor }
    : { size: 10 ** power * factor, parts: 1 };
};

export const niceSpan = (span: Span, count: number): Span => {
  let [low, high] = span;
  let last = "";
  while (high > low) {
    const { size, parts } = stepOf([low, high], count);
    const key = `${size}/${parts}`;
    if (key === last) return [low, high];
    last = key;
    low = (Math.floor((low * parts) / size) * size) / parts;
    high = (Math.ceil((high * parts) / size) * size) / parts;
  }
  return span;
};

export const ticksIn = ([low, high]: Span, count: number) => {
  if (low === high) return [low];
  const { size, parts } = stepOf([low, high], count);
  const tick = (index: number) => (index * size) / parts;
  let first = Math.round((low * parts) / size);
  let last = Math.round((high * parts) / size);
  if (tick(first) < low) first += 1;
  if (tick(last) > high) last -= 1;
  return Array.from({ length: Math.max(last - first + 1, 0) }, (_, index) => tick(first + index));
};

export const linearScale =
  ([low, high]: Span, [start, end]: Span) =>
  (value: number) => {
    const share = high === low ? 0.5 : (value - low) / (high - low);
    return start * (1 - share) + end * share;
  };

export const bandScale = <Value>(
  values: Iterable<Value>,
  [start, end]: Span,
  { inner, outer }: { inner: number; outer: number },
) => {
  const places = new Map<Value, number>();
  for (const value of values) if (!places.has(value)) places.set(value, places.size);
  const step = (end - start) / Math.max(1, places.size - inner + outer * 2);
  const first = start + (end - start - step * (places.size - inner)) / 2;
  return {
    at: (value: Value) => first + step * places.get(value)!,
    width: step * (1 - inner),
    step,
  };
};
