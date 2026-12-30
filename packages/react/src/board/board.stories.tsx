import "@culmen/css/badge.css";
import "@culmen/css/board.css";
import "@culmen/css/button.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/icon.css";
import "@culmen/css/menu.css";
import { boardColumns, openSharedBoard } from "@culmen/conformance/samples/board";
import { useState, useSyncExternalStore } from "react";
import spec from "@culmen/core/specs/board";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "../badge/badge.tsx";
import { Board } from "./board.tsx";
import type { BoardCard } from "./types.ts";

const columns = [
  { id: "todo", label: "To do" },
  { id: "doing", label: "In progress", limit: 2 },
  { id: "done", label: "Done" },
];

const cards = [
  { id: "copy", label: "Write the welcome email", column: "todo", team: "Marketing" },
  { id: "photos", label: "Choose photos for the launch page", column: "todo", team: "Design" },
  { id: "prices", label: "Agree on prices with the sales team", column: "todo", team: "Sales" },
  { id: "page", label: "Build the launch page", column: "doing", team: "Web" },
  { id: "legal", label: "Check the terms", column: "doing", team: "Legal" },
  { id: "name", label: "Pick a name", column: "done", team: "Marketing" },
];

function SharedBoard() {
  const [{ you }] = useState(openSharedBoard);
  const shared = useSyncExternalStore(you.cards.subscribe, you.cards.records, you.cards.records);
  return (
    <Board
      aria-label="Launch plan"
      columns={boardColumns}
      cards={shared}
      people={you.people}
      onCardsChange={(_, { move }) => you.applyMove(move)}
    />
  );
}

const meta = {
  title: "Components/Data display/Board",
  component: Board,
  parameters: { spec, screenshot: { width: 1100, height: 480 } },
  args: {
    "aria-label": "Launch plan",
    columns: [
      { id: "todo", label: "To do" },
      { id: "doing", label: "In progress", limit: 1 },
      { id: "review", label: "In review" },
      { id: "done", label: "Done" },
    ],
    defaultCards: [
      { id: "copy", label: "Write the email", column: "todo" },
      { id: "photos", label: "Choose photos", column: "todo" },
      { id: "page", label: "Build the page", column: "doing" },
      { id: "name", label: "Pick a name", column: "done" },
    ],
  },
  render: (args) => (
    <div style={{ inlineSize: "66rem", maxInlineSize: "100%" }}>
      <Board {...args} />
    </div>
  ),
} satisfies Meta<typeof Board<BoardCard>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const CardContent: Story = {
  render: () => (
    <div style={{ inlineSize: "52rem", maxInlineSize: "100%" }}>
      <Board
        aria-label="Launch plan"
        columns={columns}
        defaultCards={cards}
        cardHref={(card) => `#${card.id}`}
        current="page"
      >
        {(card) => <Badge>{card.team}</Badge>}
      </Board>
    </div>
  ),
};

export const OverTheLimit: Story = {
  args: {
    columns,
    defaultCards: cards.map((card) =>
      card.column === "done" ? { ...card, column: "doing" } : card,
    ),
  },
};

export const EditedTogether: Story = {
  render: () => (
    <div style={{ inlineSize: "52rem", maxInlineSize: "100%" }}>
      <SharedBoard />
    </div>
  ),
};
