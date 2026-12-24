import type { BoardCard, BoardChangeDetails, BoardColumn } from "@culmen/core/engines/board";
import type { ComponentProps, MouseEvent, ReactNode } from "react";

export type { BoardCard, BoardChangeDetails, BoardColumn };

export interface BoardProps<T extends BoardCard> extends Omit<ComponentProps<"div">, "children"> {
  columns: readonly BoardColumn[];
  cards?: readonly T[] | undefined;
  defaultCards?: readonly T[] | undefined;
  onCardsChange?: ((cards: T[], details: BoardChangeDetails) => void) | undefined;
  accepts?: ((card: T, column: string) => boolean) | undefined;
  cardHref?: ((card: T) => string) | undefined;
  onCardPress?: ((card: T, event: MouseEvent<HTMLElement>) => void) | undefined;
  current?: string | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  children?: ((card: T) => ReactNode) | undefined;
}
