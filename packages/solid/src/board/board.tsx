import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { Component } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { attributeChange, boardMessages } from "@culmen/core";
import {
  cardsByColumn,
  createBoardPresence,
  dropCard,
  keepBoardFocus,
  type BoardCard,
  type BoardChangeDetails,
  type BoardColumn,
  type BoardPlace,
  type MoveRequest,
} from "@culmen/core/engines/board";
import { namesOf, nobody, peopleAt, type SharedPeople } from "@culmen/core/engines/together";
import { boardPrimitive, type BoardListsDetails } from "@culmen/core/engines/board-primitive";
import { moreHorizontalIcon } from "@culmen/icons";
import type { TransferLists } from "@ui-sdk/core";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { BoardMenuPlace, BoardMenuProps } from "./board-menu.tsx";

export type { BoardCard, BoardChangeDetails, BoardColumn, BoardPlace };

export interface BoardProps<T extends BoardCard> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  columns: readonly BoardColumn[];
  cards?: readonly T[];
  defaultCards?: readonly T[];
  onCardsChange?: (cards: T[], details: BoardChangeDetails) => void;
  accepts?: (card: T, column: string) => boolean;
  cardHref?: (card: T) => string;
  onCardPress?: (card: T, event: MouseEvent) => void;
  people?: SharedPeople<BoardPlace> | undefined;
  current?: string | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  children?: (card: T) => JSX.Element;
}

const sameFields = <T extends object>(one: T | undefined, other: T | undefined) => {
  if (one === other) return true;
  if (!one || !other || Object.getPrototypeOf(one) !== Object.prototype) return false;
  const keys = Object.keys(one) as (keyof T)[];
  return (
    keys.length === Object.keys(other).length &&
    keys.every((key) => Object.is(one[key], other[key]))
  );
};

export function Board<T extends BoardCard>(props: BoardProps<T>) {
  const { t } = useMessages(boardMessages);
  const merged = merge({ headingLevel: 3 } as const, props);
  const rest = omit(
    merged,
    "columns",
    "cards",
    "defaultCards",
    "onCardsChange",
    "accepts",
    "cardHref",
    "onCardPress",
    "people",
    "current",
    "headingLevel",
    "children",
    "class",
  );
  const id = createUniqueId();
  const [own, setOwn] = createSignal<readonly T[]>(untrack(() => props.defaultCards ?? []));
  const cards = () => props.cards ?? own();
  const byId = createMemo(() => new Map(cards().map((card) => [card.id, card])));
  const lists = createMemo(() =>
    Object.fromEntries(
      [...cardsByColumn(merged.columns, cards())].map(([column, held]) => [
        column,
        held.map((card) => card.id),
      ]),
    ),
  );
  const columnLabel = (column: string) =>
    merged.columns.find((entry) => entry.id === column)?.label;

  const change = (next: TransferLists, details: BoardListsDetails) => {
    const result = dropCard(merged.columns, cards(), next, {
      card: details.key,
      column: details.to,
      index: details.index,
    });
    if (!result) return details.cancel();
    const attributed = Object.defineProperty(attributeChange(details), "move", {
      value: result.move,
      enumerable: true,
    }) as BoardListsDetails & BoardChangeDetails;
    props.onCardsChange?.(result.cards, attributed);
    if (!details.canceled) setOwn(result.cards);
  };

  const board = usePrimitive(boardPrimitive, () => ({
    lists: lists(),
    order: merged.columns.map((column) => column.id),
    opens: merged.cardHref !== undefined || merged.onCardPress !== undefined,
    onListsChange: change,
    accepts: (card, column) => {
      const held = byId().get(card);
      return held !== undefined && (props.accepts?.(held, column) ?? true);
    },
    cardLabel: (card) => byId().get(card)?.label,
    columnLabel,
    message: ({ type, label, list, position, total }) =>
      t(`board.${type}`, { card: label, column: list, position, total }),
  }));
  const { slot: useSlot } = board;
  const [state, setState] = createSignal(untrack(() => board.instance.get()));
  onCleanup(board.instance.subscribe(() => setState(() => board.instance.get())));
  const shown = createMemo(() => board.api.transfer.lists(state()));

  const [menu, setMenu] = createSignal<BoardMenuPlace | null>(null);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [Menu, setMenuComponent] = createSignal<Component<BoardMenuProps> | null>(null);
  let moved = false;
  let root: HTMLDivElement | undefined;
  const placeOf = (card: string) => {
    const column = byId().get(card)?.column;
    const held = column === undefined ? undefined : lists()[column];
    return column === undefined || !held ? undefined : { column, held, index: held.indexOf(card) };
  };
  const openMenu = (card: string, anchor: HTMLElement) => {
    const place = placeOf(card);
    if (!place) return;
    moved = false;
    setMenu({
      card,
      anchor,
      columns: merged.columns.filter(
        ({ id: column }) =>
          column !== place.column && (props.accepts?.(byId().get(card)!, column) ?? true),
      ),
      first: place.index === 0,
      last: place.index === place.held.length - 1,
    });
    setMenuOpen(true);
    if (!untrack(Menu))
      void import("./board-menu.tsx").then(
        ({ BoardMenu }) => setMenuComponent(() => BoardMenu),
        (error: unknown) => {
          setMenuOpen(false);
          throw error;
        },
      );
  };
  const move = (request: MoveRequest, event: Event) => {
    moved = board.api.move(request, event);
  };
  const step = (card: string, by: -1 | 1, event: Event) => {
    const place = placeOf(card);
    if (place) move({ card, column: place.column, index: place.index + by }, event);
  };
  const [there, setThere] = createSignal(nobody);
  const presence = createMemo(() => props.people && createBoardPresence(props.people));
  onSettled(() => root && keepBoardFocus(root));
  createEffect(presence, (people) => {
    if (!people || !root) {
      setThere(nobody);
      return;
    }
    const read = () => setThere(people.read());
    const stops = [people.follow(root), people.subscribe(read)];
    read();
    return () => {
      for (const stop of stops) stop();
    };
  });
  createEffect(
    () => [presence(), (menuOpen() && menu()?.card) || props.current] as const,
    ([people, current]) => people?.open(current),
  );
  const afterMenu = () =>
    root?.querySelector<HTMLElement>(
      `[data-card="${CSS.escape(menu()?.card ?? "")}"] > .culmen-board__${moved ? "handle" : "move"}`,
    ) ?? null;

  const Card = (cardProps: { id: string }) => {
    const card = createMemo(() => byId().get(cardProps.id), { equals: sameFields });
    const peopleId = createUniqueId();
    const handle = {
      get "aria-describedby"() {
        const people = peopleAt(there(), cardProps.id);
        return people ? `${id}-hint ${peopleId}` : `${id}-hint`;
      },
      get "aria-current"() {
        return props.current === cardProps.id ? ("true" as const) : undefined;
      },
      class: "culmen-board__handle",
    };
    const part = () => ({ value: cardProps.id });
    const item = useSlot("card", part, { class: "culmen-board__card" });
    const title = useSlot("handle", part, handle);
    const menuButton = useSlot("menu", part);
    return (
      <Show when={card()}>
        {(shownCard) => (
          <li {...item} data-card={cardProps.id}>
            <Show
              when={merged.cardHref}
              fallback={
                <button
                  type="button"
                  {...title}
                  onClick={(event) => props.onCardPress?.(shownCard(), event)}
                >
                  {shownCard().label}
                </button>
              }
            >
              {(href) => (
                <a
                  draggable="false"
                  {...title}
                  href={href()(shownCard())}
                  onClick={(event) => props.onCardPress?.(shownCard(), event)}
                >
                  {shownCard().label}
                </a>
              )}
            </Show>
            <IconButton
              {...menuButton}
              class="culmen-board__move"
              icon={moreHorizontalIcon}
              size="sm"
              tooltip={false}
              aria-label={t("board.actions", { card: shownCard().label })}
              aria-haspopup="menu"
              aria-expanded={menuOpen() && menu()?.card === cardProps.id ? "true" : "false"}
              onClick={(event) => openMenu(cardProps.id, event.currentTarget)}
            />
            <Show when={props.children}>
              {(render) => <div class="culmen-board__content">{render()(shownCard())}</div>}
            </Show>
            <Show when={peopleAt(there(), cardProps.id)}>
              {(others) => (
                <div
                  class="culmen-board__people"
                  id={peopleId}
                  role="group"
                  aria-label={t("board.here", { names: namesOf(others()) })}
                >
                  <For each={others()} keyed={(person) => person.key}>
                    {(person) => (
                      <span
                        class="culmen-board__person"
                        dir="auto"
                        style={{ "--culmen-board-person": person().hue }}
                      >
                        {person().name}
                      </span>
                    )}
                  </For>
                </div>
              )}
            </Show>
          </li>
        )}
      </Show>
    );
  };

  const group = useSlot("root", () => ({}), rest);
  return (
    <div
      role="group"
      {...group}
      ref={(element: HTMLDivElement) => {
        root = element;
      }}
      class={["culmen-board", merged.class]}
    >
      <span class="culmen-board__hint" id={`${id}-hint`}>
        {t("board.hint")}
      </span>
      <For each={merged.columns} keyed={(column) => column.id}>
        {(column, index) => {
          const held = () => shown()[column().id] ?? [];
          const over = () => column().limit !== undefined && held().length > column().limit!;
          const region = useSlot("column", () => ({ value: column().id }));
          const heading = () => `${id}-${index()}`;
          return (
            <section
              {...region}
              class="culmen-board__column"
              aria-labelledby={heading()}
              data-over={over() ? "" : undefined}
            >
              <div class="culmen-board__header">
                <Dynamic
                  component={`h${merged.headingLevel}` as const}
                  class="culmen-board__heading"
                  id={heading()}
                >
                  {column().label}
                </Dynamic>
                <span class="culmen-board__count">
                  {column().limit === undefined
                    ? t("board.count", { count: held().length })
                    : t(over() ? "board.over" : "board.limit", {
                        count: held().length,
                        limit: column().limit!,
                      })}
                </span>
              </div>
              <ul class="culmen-board__cards" role="list" aria-labelledby={heading()}>
                <For each={held()}>{(card) => <Card id={card} />}</For>
              </ul>
              <Show when={held().length === 0}>
                <p class="culmen-board__empty">{t("board.empty")}</p>
              </Show>
            </section>
          );
        }}
      </For>
      <Show when={Menu()}>
        {(Loaded) => (
          <Show when={menu()}>
            {(place) => (
              <Dynamic
                component={Loaded()}
                place={place()}
                onColumn={(column: string, event: Event) =>
                  move({ card: place().card, column }, event)
                }
                onStep={(by: -1 | 1, event: Event) => step(place().card, by, event)}
                onClose={() => setMenuOpen(false)}
                finalFocus={afterMenu}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}
