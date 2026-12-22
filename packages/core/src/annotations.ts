import type { Passage, PassageBox } from "./passages.ts";

export interface Annotation extends Partial<Passage> {
  id: string;
  author: string;
  body: string;
  time?: string;
  agent?: boolean;
  resolved?: boolean;
  outdated?: boolean;
  saving?: boolean;
}

export type NewAnnotation = Partial<Passage> & { body: string };

export interface AnnotationDraft<About extends object = Partial<Passage>> {
  key: number;
  about: About;
  body: string;
  sent?: { body: string; seen: ReadonlySet<string>; shown?: string };
  hasFailed?: boolean;
}

export const passageIn = ({ start, end, quote }: Partial<Passage>): Passage | null =>
  start === undefined || end === undefined
    ? null
    : { start, end, ...(quote === undefined ? {} : { quote }) };

export const isDraftOpen = ({ sent }: Pick<AnnotationDraft, "sent">) => sent?.shown === undefined;

export const isDraftWaiting = ({ body, sent }: Pick<AnnotationDraft, "body" | "sent">) =>
  sent !== undefined && body.trim() === sent.body;

export const settleDrafts = <About extends object>(
  drafts: readonly AnnotationDraft<About>[],
  items: readonly Annotation[],
  isSameTarget: (item: Annotation, about: About) => boolean,
): { drafts: readonly AnnotationDraft<About>[]; landed: ReadonlyMap<number, string> } => {
  const landed = new Map<number, string>();
  const claimed = new Set<string>();
  const next = drafts.flatMap((draft): AnnotationDraft<About>[] => {
    const { sent, ...unsent } = draft;
    if (!sent) return [draft];
    const item = items.find(
      ({ id, body, ...rest }) =>
        !sent.seen.has(id) &&
        !claimed.has(id) &&
        body.trim() === sent.body &&
        isSameTarget({ id, body, ...rest }, draft.about),
    );
    if (!item) return sent.shown === undefined ? [draft] : [{ ...unsent, hasFailed: true }];
    claimed.add(item.id);
    if (draft.body.trim() !== sent.body) return [unsent];
    landed.set(draft.key, item.id);
    if (!item.saving) return [];
    return sent.shown === item.id ? [draft] : [{ ...draft, sent: { ...sent, shown: item.id } }];
  });
  return {
    drafts:
      next.length === drafts.length && next.every((draft, index) => draft === drafts[index])
        ? drafts
        : next,
    landed,
  };
};

const isIn = ({ x, y, width, height }: PassageBox, point: { x: number; y: number }) =>
  point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;

export const passageAt = <P extends { boxes: readonly PassageBox[] }>(
  passages: readonly P[],
  point: { x: number; y: number },
): P | undefined => passages.findLast(({ boxes }) => boxes.some((box) => isIn(box, point)));

export interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

export const placeByPassage = ({
  first,
  last,
  view,
  width,
  height,
  gap,
}: {
  first: Edges;
  last: Edges;
  view: Edges;
  width: number;
  height: number;
  gap: number;
}): { x: number; y: number } | null => {
  const x = clamp((last.left + last.right - width) / 2, view.left, view.right - width);
  const below = last.bottom + gap;
  if (below >= view.top && below + height <= view.bottom) return { x, y: below };
  const above = first.top - gap - height;
  if (above >= view.top && above + height <= view.bottom) return { x, y: above };
  const between = Math.min(last.top - gap, view.bottom) - height;
  return between >= Math.max(first.bottom + gap, view.top) ? { x, y: between } : null;
};
