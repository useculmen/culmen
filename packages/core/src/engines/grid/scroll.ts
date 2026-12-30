export interface ShownRows {
  count: number;
  skipped: number;
}

export interface RowScrollSize {
  rows: number;
  rowSize: number;
  view: number;
}

export interface RowScroll {
  resize: (size: RowScrollSize) => void;
  top: () => number;
  shownTop: () => number;
  shownRows: () => ShownRows;
  moveTo: (top: number) => void;
  aimAt: (top: number) => number;
  scrolledTo: (shownTop: number) => void;
}

const mostHeight = 8_000_000;

const edge = 1_000_000;

const mostDrift = 250_000;

const nearViews = 4;

const nearHeight = 5000;

const stretch = (value: number, from: number, to: number) => {
  if (value <= edge) return value;
  if (value >= from - edge) return to - (from - value);
  return edge + ((value - edge) * (to - 2 * edge)) / (from - 2 * edge);
};

export function createRowScroll(): RowScroll {
  let size: RowScrollSize = { rows: 0, rowSize: 0, view: 0 };
  let shownTop = 0;
  let shown: ShownRows = { count: 0, skipped: 0 };
  let aim: { top: number; skipped: number } | undefined;

  const isTall = () => shown.count < size.rows;
  const lastTop = () => size.rows * size.rowSize - size.view;
  const lastShownTop = () => shown.count * size.rowSize - size.view;
  const top = () => shownTop + shown.skipped * size.rowSize;

  const place = (wanted: number, shownNear: number) => {
    const skipped = isTall() ? Math.round((wanted - shownNear) / size.rowSize) : 0;
    return { top: wanted - skipped * size.rowSize, skipped };
  };

  const show = (next: { top: number; skipped: number }) => {
    shownTop = next.top;
    if (next.skipped !== shown.skipped) shown = { ...shown, skipped: next.skipped };
  };

  const placeFor = (wanted: number) =>
    place(wanted, isTall() ? stretch(wanted, lastTop(), lastShownTop()) : wanted);

  const isNear = (distance: number) =>
    Math.abs(distance) <= Math.max(nearHeight, nearViews * size.view);

  const settle = () => {
    const now = top();
    const wanted = Math.max(0, Math.min(now, lastTop()));
    const next = placeFor(wanted);
    const spare = Math.min(wanted, lastTop() - wanted) / 2;
    const isPast = Math.abs(now - wanted) > 1;
    if (isPast || Math.abs(next.top - shownTop) > Math.max(1, Math.min(mostDrift, spare)))
      show(next);
  };

  return {
    resize: (next) => {
      const { rows, rowSize, view } = next;
      if (rows === size.rows && rowSize === size.rowSize && view === size.view) return;
      const before = top();
      size = next;
      const count = rowSize > 0 ? Math.min(rows, Math.floor(mostHeight / rowSize)) : rows;
      if (count !== shown.count) shown = { ...shown, count };
      if (isTall()) {
        show(place(before, shownTop));
        settle();
      } else show({ top: before, skipped: 0 });
    },
    top,
    shownTop: () => shownTop,
    shownRows: () => shown,
    moveTo: (next) => show(placeFor(next)),
    aimAt: (next) => {
      const distance = next - top();
      const near = shownTop + distance;
      if (!isTall() || (isNear(distance) && near >= 0 && near <= lastShownTop())) return near;
      aim = placeFor(next);
      if (Math.abs(aim.top - shownTop) < 1) aim = place(next, aim.top + size.rowSize);
      return aim.top;
    },
    scrolledTo: (next) => {
      const distance = next - shownTop;
      if (aim && Math.abs(next - aim.top) < 1) show({ ...aim, top: next });
      else if (isTall() && !isNear(distance)) {
        const far = stretch(next, lastShownTop(), lastTop());
        const near = top() + distance;
        const wanted = distance > 0 ? Math.max(far, near) : Math.min(far, near);
        show({ ...place(wanted, next), top: next });
      } else shownTop = next;
      aim = undefined;
      if (!isTall()) return;
      if (next <= 0) show({ top: next, skipped: 0 });
      else if (next >= lastShownTop() - 1) show({ top: next, skipped: size.rows - shown.count });
      else settle();
    },
  };
}
