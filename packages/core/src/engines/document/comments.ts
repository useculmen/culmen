import type { Node } from "prosemirror-model";
import type { EditorState, Transaction } from "prosemirror-state";
import { quoteFinder, type QuotedPassage } from "../../passages.ts";
import type { DocumentComment } from "./contract.ts";

export interface Span {
  from: number;
  to: number;
}

export interface CommentsState {
  comments: readonly DocumentComment[];
  places: ReadonlyMap<string, Span>;
  current: string | null;
}

export const noComments: CommentsState = { comments: [], places: new Map(), current: null };

const aroundLength = 32;
const reach = aroundLength * 4;

const leafText = ({ type, attrs }: Node): string => {
  if (type.name === "break") return "\n";
  return String(attrs["label"] ?? (attrs["alt"] || (attrs["src"] ?? attrs["source"] ?? "")));
};

const textBetween = (doc: Node, from: number, to: number) =>
  doc.textBetween(Math.max(0, from), Math.min(doc.content.size, to), "\n", leafText);

const passageAt = (doc: Node, { from, to }: Span): QuotedPassage => ({
  quote: textBetween(doc, from, to).trim(),
  before: textBetween(doc, from - reach, from).slice(-aroundLength),
  after: textBetween(doc, to, to + reach).slice(0, aroundLength),
});

const placeFinder = (doc: Node) => {
  const pieces: { start: number; end: number; at: number; isText: boolean }[] = [];
  let text = "";
  doc.descendants((node, at) => {
    if (node.isTextblock) text += "\n";
    if (!node.isInline) return;
    const start = text.length;
    text += node.isText ? node.text! : leafText(node);
    pieces.push({ start, end: text.length, at, isText: node.isText });
  });
  const find = quoteFinder(text);
  return (passage: QuotedPassage): Span | null => {
    const found = find(passage);
    if (!found) return null;
    const first = pieces.find(({ end }) => end > found.start)!;
    const last = pieces.findLast(({ start }) => start < found.end)!;
    return {
      from: first.at + (first.isText ? found.start - first.start : 0),
      to: last.at + (last.isText ? found.end - last.start : 1),
    };
  };
};

const isSamePassage = (one: DocumentComment, other: QuotedPassage) =>
  one.quote === other.quote && one.before === other.before && one.after === other.after;

const placeAll = (
  doc: Node,
  comments: readonly DocumentComment[],
  placeOf: (id: string) => Span | undefined,
): Pick<CommentsState, "comments" | "places"> => {
  const places = new Map<string, Span>();
  let find: ReturnType<typeof placeFinder> | undefined;
  const next = comments.map((comment): DocumentComment => {
    const { outdated = false, ...rest } = comment;
    const known = placeOf(comment.id);
    const place = known ?? (find ??= placeFinder(doc))(comment);
    if (!place) return outdated ? comment : { ...rest, outdated: true };
    places.set(comment.id, place);
    return outdated ? rest : comment;
  });
  return { comments: next.every((one, at) => one === comments[at]) ? comments : next, places };
};

const readAgain = (
  doc: Node,
  { comments, places }: Pick<CommentsState, "comments" | "places">,
): readonly DocumentComment[] => {
  const next = comments.map((comment) => {
    const place = places.get(comment.id);
    const passage = place && passageAt(doc, place);
    return !passage || isSamePassage(comment, passage) ? comment : { ...comment, ...passage };
  });
  return next.every((one, at) => one === comments[at]) ? comments : next;
};

export interface OfferedPassage {
  passage: QuotedPassage;
  place: Span;
}

const move = ({ from, to }: Span, { mapping }: Transaction): Span => ({
  from: mapping.map(from, 1),
  to: mapping.map(to, -1),
});

export const followOffer = (offer: OfferedPassage, tr: Transaction): OfferedPassage | undefined => {
  const place = move(offer.place, tr);
  return place.from < place.to ? { ...offer, place } : undefined;
};

export const setComments = (
  { places }: CommentsState,
  doc: Node,
  comments: readonly DocumentComment[],
  current: string | null,
  offer: OfferedPassage | undefined,
  hasNewText: boolean,
): CommentsState => {
  const offered =
    offer &&
    comments.find((comment) => !places.has(comment.id) && isSamePassage(comment, offer.passage));
  const placed = placeAll(
    doc,
    comments,
    (id) => places.get(id) ?? (id === offered?.id ? offer?.place : undefined),
  );
  return {
    ...placed,
    comments: hasNewText ? readAgain(doc, placed) : placed.comments,
    current,
  };
};

export const followComments = (state: CommentsState, tr: Transaction): CommentsState => {
  if (!tr.docChanged || state.comments.length === 0) return state;
  const moved = new Map<string, Span>();
  for (const [id, last] of state.places) {
    const place = move(last, tr);
    if (place.from < place.to && passageAt(tr.doc, place).quote !== "") moved.set(id, place);
  }
  const placed = placeAll(tr.doc, state.comments, (id) => moved.get(id));
  return { ...state, places: placed.places, comments: readAgain(tr.doc, placed) };
};

export const passageToComment = ({ doc, selection }: EditorState): OfferedPassage | null => {
  const { empty, from, to, $from } = selection;
  if (empty && !$from.parent.isTextblock) return null;
  const place = empty ? { from: $from.start(), to: $from.end() } : { from, to };
  const passage = passageAt(doc, place);
  return passage.quote === "" ? null : { passage, place };
};
