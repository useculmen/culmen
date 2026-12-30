"use client";

import { boardMessages, keepEqual } from "@culmen/core";
import type { BoardCard, BoardColumn } from "@culmen/core/engines/board";
import {
  namesOf,
  peopleAt,
  type ShownPeople,
  type ShownPerson,
} from "@culmen/core/engines/together";
import type { boardPrimitive } from "@culmen/core/engines/board-primitive";
import { moreHorizontalIcon } from "@culmen/icons";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import {
  memo,
  useId,
  useMemo,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";

export type BoardHandle = PrimitiveHandle<typeof boardPrimitive>;

export interface BoardActions {
  press: (id: string, event: MouseEvent<HTMLElement>) => void;
  openMenu: (id: string, event: MouseEvent<HTMLElement>) => void;
}

interface SharedProps<T extends BoardCard> {
  board: BoardHandle;
  hintId: string;
  actions: BoardActions;
  content: ((card: T) => ReactNode) | undefined;
}

interface CardProps<T extends BoardCard> extends SharedProps<T> {
  card: T;
  href: string | undefined;
  isCurrent: boolean;
  isMenuOpen: boolean;
  others: readonly ShownPerson[] | undefined;
}

function ContentParts<T extends BoardCard>({
  card,
  content,
}: {
  card: T;
  content: (card: T) => ReactNode;
}) {
  return <div className="culmen-board__content">{content(card)}</div>;
}

const Content = memo(ContentParts) as typeof ContentParts;

function CardParts<T extends BoardCard>({
  board,
  hintId,
  actions,
  content,
  card,
  href,
  isCurrent,
  isMenuOpen,
  others,
}: CardProps<T>) {
  const { t } = useMessages(boardMessages);
  const { id, label } = card;
  const part = { value: id };
  const peopleId = useId();
  return (
    <Part of={board} slot="card" keyed={part} as="li" className="culmen-board__card" data-card={id}>
      <Part
        of={board}
        slot="handle"
        keyed={part}
        as="button"
        render={href === undefined ? <button type="button" /> : <a href={href} draggable={false} />}
        className="culmen-board__handle"
        aria-describedby={others ? `${hintId} ${peopleId}` : hintId}
        aria-current={isCurrent ? "true" : undefined}
        onClick={(event) => actions.press(id, event)}
      >
        {label}
      </Part>
      <Part
        of={board}
        slot="menu"
        keyed={part}
        as="button"
        render={
          <IconButton
            className="culmen-board__move"
            icon={moreHorizontalIcon}
            size="sm"
            tooltip={false}
            aria-label={t("board.actions", { card: label })}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            onClick={(event) => actions.openMenu(id, event)}
          />
        }
      />
      {content && <Content card={card} content={content} />}
      {others && (
        <div
          className="culmen-board__people"
          id={peopleId}
          role="group"
          aria-label={t("board.here", { names: namesOf(others) })}
        >
          {others.map(({ key, name, hue }) => (
            <span
              key={key}
              className="culmen-board__person"
              dir="auto"
              style={{ "--culmen-board-person": hue } as CSSProperties}
            >
              {name}
            </span>
          ))}
        </div>
      )}
    </Part>
  );
}

const Card = memo(CardParts, (last, next) =>
  (Object.keys(next) as (keyof typeof next)[]).every((key) =>
    key === "card"
      ? Object.is(keepEqual(last.card, next.card), last.card)
      : Object.is(last[key], next[key]),
  ),
) as typeof CardParts;

export interface BoardColumnProps<T extends BoardCard> extends SharedProps<T> {
  column: BoardColumn;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  held: string;
  byId: ReadonlyMap<string, T>;
  cardHref: ((card: T) => string) | undefined;
  current: string | undefined;
  menuCard: string | undefined;
  there: ShownPeople;
}

export const joinIds = (ids: readonly string[]) => JSON.stringify(ids);

function ColumnParts<T extends BoardCard>({
  column: { id, label, limit },
  headingLevel: Heading,
  held,
  byId,
  cardHref,
  current,
  menuCard,
  there,
  ...shared
}: Omit<BoardColumnProps<T>, "headingLevel"> & { headingLevel: "h2" | "h3" | "h4" | "h5" | "h6" }) {
  const { board } = shared;
  const { t } = useMessages(boardMessages);
  const drafted = useSyncExternalStore(
    board.instance.subscribe,
    () => {
      const state = board.instance.get();
      return state.moving ? joinIds(board.api.transfer.lists(state)[id] ?? []) : null;
    },
    () => null,
  );
  const ids = useMemo(() => JSON.parse(drafted ?? held) as string[], [drafted, held]);
  const count = ids.length;
  const isOver = limit !== undefined && count > limit;
  const headingId = useId();
  return (
    <Part
      of={board}
      slot="column"
      keyed={{ value: id }}
      as="section"
      className="culmen-board__column"
      aria-labelledby={headingId}
      data-over={isOver ? "" : undefined}
    >
      <div className="culmen-board__header">
        <Heading className="culmen-board__heading" id={headingId}>
          {label}
        </Heading>
        <span className="culmen-board__count">
          {limit === undefined
            ? t("board.count", { count })
            : t(isOver ? "board.over" : "board.limit", { count, limit })}
        </span>
      </div>
      <ul className="culmen-board__cards" role="list" aria-labelledby={headingId}>
        {ids.map((cardId) => {
          const card = byId.get(cardId);
          return (
            card && (
              <Card
                key={cardId}
                {...shared}
                card={card}
                href={cardHref?.(card)}
                isCurrent={current === cardId}
                isMenuOpen={menuCard === cardId}
                others={peopleAt(there, cardId)}
              />
            )
          );
        })}
      </ul>
      {count === 0 && <p className="culmen-board__empty">{t("board.empty")}</p>}
    </Part>
  );
}

const Kept = memo(ColumnParts) as typeof ColumnParts;

export function BoardColumnRegion<T extends BoardCard>({
  headingLevel,
  ...rest
}: BoardColumnProps<T>) {
  return <Kept {...rest} headingLevel={`h${headingLevel}`} />;
}
