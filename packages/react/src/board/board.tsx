"use client";

import { attributeChange, boardMessages } from "@culmen/core";
import {
  cardsByColumn,
  createBoardPresence,
  dropCard,
  keepBoardFocus,
  type BoardCard,
  type BoardChangeDetails,
  type BoardColumn,
  type MoveRequest,
} from "@culmen/core/engines/board";
import { nobody } from "@culmen/core/engines/together";
import { boardPrimitive, type BoardListsDetails } from "@culmen/core/engines/board-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import type { MenuFocus } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import { mergeRefs } from "../refs.ts";
import { useStableActions } from "../stable-actions.ts";
import { useStableHandle } from "../stable-handle.ts";
import { BoardColumnRegion, joinIds } from "./board-column.tsx";
import type { BoardProps } from "./types.ts";

interface MenuPlace {
  card: string;
  anchor: HTMLElement;
  columns: readonly BoardColumn[];
  isFirst: boolean;
  isLast: boolean;
}

const loadMenu = () => import("./board-menu.tsx");

const readNobody = () => nobody;
const neverChanges = () => () => undefined;

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

export function Board<T extends BoardCard>({
  columns,
  cards: given,
  defaultCards,
  onCardsChange,
  accepts,
  cardHref,
  onCardPress,
  people,
  current,
  headingLevel = 3,
  children,
  className,
  ref,
  ...rest
}: BoardProps<T>) {
  const { t } = useMessages(boardMessages);
  const hintId = useId();
  const [own, setOwn] = useState<readonly T[]>(() => defaultCards ?? []);
  const cards = given ?? own;
  const byId = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);
  const lists = useMemo(
    () =>
      Object.fromEntries(
        [...cardsByColumn(columns, cards)].map(([column, held]) => [
          column,
          held.map((card) => card.id),
        ]),
      ),
    [columns, cards],
  );
  const accepted = (card: string, column: string) => {
    const held = byId.get(card);
    return held !== undefined && (accepts?.(held, column) ?? true);
  };

  const handle = usePrimitive(boardPrimitive, {
    lists,
    order: columns.map((column) => column.id),
    opens: cardHref !== undefined || onCardPress !== undefined,
    onListsChange: (next, details) => {
      const result = dropCard(columns, cards, next, {
        card: details.key,
        column: details.to,
        index: details.index,
      });
      if (!result) return details.cancel();
      const attributed = Object.defineProperty(attributeChange(details), "move", {
        value: result.move,
        enumerable: true,
      }) as BoardListsDetails & BoardChangeDetails;
      onCardsChange?.(result.cards, attributed);
      if (!details.canceled) setOwn(result.cards);
    },
    accepts: accepted,
    cardLabel: (card) => byId.get(card)?.label,
    columnLabel: (column) => columns.find((entry) => entry.id === column)?.label,
    message: ({ type, label, list, position, total }) =>
      t(`board.${type}`, { card: label, column: list, position, total }),
  });
  const board = useStableHandle(handle);

  const root = useRef<HTMLDivElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const presence = useMemo(() => people && createBoardPresence(people), [people]);
  const there = useSyncExternalStore(
    presence ? presence.subscribe : neverChanges,
    presence ? presence.read : readNobody,
    readNobody,
  );
  useEffect(() => presence?.follow(root.current!), [presence]);
  useEffect(() => keepBoardFocus(root.current!), []);
  const [Menu, setMenu] = useState<LoadedMenu>();
  const [menu, setPlace] = useState<MenuPlace | null>(null);
  const [menuFocus, setMenuFocus] = useState<MenuFocus | null>(null);
  const hasMoved = useRef(false);
  const openCard = (menuFocus && menu?.card) || current;
  useEffect(() => presence?.open(openCard), [presence, openCard]);

  const placeOf = (card: string) => {
    const column = byId.get(card)?.column;
    const held = column === undefined ? undefined : lists[column];
    return column === undefined || !held ? undefined : { column, held, index: held.indexOf(card) };
  };
  const move = (request: MoveRequest, event: Event) => {
    flushSync(() => {
      hasMoved.current = board.api.move(request, event);
    });
  };
  const actions = useStableActions({
    press: (id: string, event: MouseEvent<HTMLElement>) => {
      const card = byId.get(id);
      if (card) onCardPress?.(card, event);
    },
    openMenu: (card: string, { currentTarget, detail }: MouseEvent<HTMLElement>) => {
      const place = placeOf(card);
      if (!place) return;
      hasMoved.current = false;
      setPlace({
        card,
        anchor: currentTarget,
        columns: columns.filter(({ id }) => id !== place.column && accepted(card, id)),
        isFirst: place.index === 0,
        isLast: place.index === place.held.length - 1,
      });
      setMenuFocus(detail === 0 ? "first" : "popup");
      if (Menu) return;
      void loadMenu().then(setMenu, (error: unknown) => {
        setMenuFocus(null);
        throw error;
      });
    },
  });

  return (
    <Part
      role="group"
      {...rest}
      of={handle}
      slot="root"
      keyed={{}}
      as="div"
      ref={attach}
      className={classes("culmen-board", className)}
    >
      <span className="culmen-board__hint" id={hintId}>
        {t("board.hint")}
      </span>
      {columns.map((column) => (
        <BoardColumnRegion
          key={column.id}
          board={board}
          hintId={hintId}
          actions={actions}
          content={children}
          column={column}
          headingLevel={headingLevel}
          held={joinIds(lists[column.id] ?? [])}
          byId={byId}
          cardHref={cardHref}
          current={current}
          there={there}
          menuCard={menuFocus ? menu?.card : undefined}
        />
      ))}
      {Menu && menu && (
        <Menu.BoardMenu
          anchor={menu.anchor}
          focus={menuFocus}
          columns={menu.columns}
          isFirst={menu.isFirst}
          isLast={menu.isLast}
          onColumn={(column, event) => move({ card: menu.card, column }, event)}
          onStep={(by, event) => {
            const place = placeOf(menu.card);
            if (place)
              move({ card: menu.card, column: place.column, index: place.index + by }, event);
          }}
          onClose={() => setMenuFocus(null)}
          finalFocus={() =>
            root.current?.querySelector<HTMLElement>(
              `[data-card="${CSS.escape(menu.card)}"] > .culmen-board__${hasMoved.current ? "handle" : "move"}`,
            ) ?? null
          }
        />
      )}
    </Part>
  );
}
