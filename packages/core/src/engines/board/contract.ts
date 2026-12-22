import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";

export interface BoardColumn {
  id: string;
  label: string;
  limit?: number;
}

export interface BoardCard {
  id: string;
  label: string;
  column: string;
}

export interface BoardMove {
  card: string;
  from: string;
  to: string;
  index: number;
  before?: string;
  after?: string;
}

export interface BoardChangeDetails extends ChangeDetails {
  move: BoardMove;
}

export const boardData = {
  columns: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "The value the column stands for" },
      label: { type: "string", required: true, holds: "The visible heading of the column" },
      limit: {
        type: "number",
        holds: "How many cards the column should hold. More are allowed, and marked",
      },
    },
    holds: "The columns, in order",
  },
  cards: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the card that no other has" },
      label: { type: "string", required: true, holds: "The visible title of the card" },
      column: { type: "string", required: true, holds: "The id of the column that holds it" },
    },
    holds: "The cards of every column, each column's from top to bottom",
  },
} as const satisfies Record<string, DataSpec>;

export const boardActions = {
  move: {
    summary: "Move a card to another column, or to another place in its own",
    inputs: {
      card: { type: "string", required: true, holds: "The id of the card" },
      column: { type: "string", required: true, holds: "The id of the column it goes to" },
      index: {
        type: "number",
        holds: "Its place in that column, from 0 at the top. The end when left out",
      },
      before: {
        type: "string",
        holds: "The id of the card it goes above, instead of a place",
      },
    },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
